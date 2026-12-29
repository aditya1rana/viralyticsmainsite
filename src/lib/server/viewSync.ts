/* eslint-disable @typescript-eslint/no-explicit-any */
// Refreshes clip views the way the bot's dashboard does (src/dashboard/instaflow/viewSync.ts).
// Keep the two in step when either changes.
//   YouTube: the Data API (50 videos a request), or the video page without a key.
//   Instagram: apify~instagram-reel-scraper. TikTok: clockworks~tiktok-scraper.
//   X: xquik~x-tweet-scraper (the bot doesn't sync X views; this is the site's own).
//
// Apify runs can take minutes, longer than a request should stay open on the free plan. So the
// runs are started here and return at once; the admin's page then asks every few seconds whether
// each run has finished, and the views are saved when it has. One run per platform per sync.
//
// "Smart" mode, the default for a whole campaign, skips work that would only spend Apify credit:
// ended campaigns, videos older than 21 days, and videos updated in the last 3 hours. Videos still
// at 0 views are always tried. "Full" mode refreshes everything. Views only ever go up, so a scraper
// hiccup never wipes a real number.
import "server-only";
import type { Platform } from "@prisma/client";
import { db } from "./db";
import { UserError } from "./result";
import { instagramShortcode } from "./profileLookup";
import { apifyAllows, apifyStopNote, apifyTokens, withApifyKey } from "./apifyBudget";

const APIFY = "https://api.apify.com/v2";
const IG_ACTOR = "apify~instagram-reel-scraper";
const TT_ACTOR = "clockworks~tiktok-scraper";
const X_ACTOR = "xquik~x-tweet-scraper";
const MAX_PER_RUN = 300;
const SMART_MAX_AGE_DAYS = 21;
const SMART_RECENT_HOURS = 3;
const PLACEHOLDER_HANDLES = ["instagram_creator", "tiktok_creator", "youtube_creator", "discord_creator", "creator", "unknown"];

export type SyncMode = "smart" | "full";
export type ApifyPlatform = Extract<Platform, "INSTAGRAM_REELS" | "TIKTOK" | "X_VIDEOS">;
/** A started Apify run the page follows until it finishes. `ids` are the clips it was asked for. */
export type SyncRun = { platform: ApifyPlatform; runId: string; ids: string[] };
export type SyncStart = {
  /** Clips checked or being checked. */
  total: number;
  skipped: number;
  skippedReasons: { ended: number; old: number; recent: number };
  /** Clips whose views went up so far (YouTube is finished by the time this returns). */
  updated: number;
  /** Clips the platform wouldn't return: deleted, private, or a link that isn't a video. */
  unavailable: number;
  /** Clips that couldn't be read this time; trying again later may work. */
  failed: number;
  runs: SyncRun[];
  notes: string[];
};
export type RunCheck = { state: "running" } | { state: "done"; updated: number; unavailable: number; note?: string };

type Sub = { id: string; originalUrl: string; platform: Platform; viewsCount: number; uncountedViews: number };

async function fetchJson(url: string, init: RequestInit = {}, ms = 20_000): Promise<{ ok: boolean; status: number; body: any }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
    return { ok: res.ok, status: res.status, body: await res.json().catch(() => null) };
  } finally {
    clearTimeout(timer);
  }
}

/** Apify's own wording for a refused request, turned into something staff can act on. */
function apifyProblem(status: number, body: any): Error {
  const msg = String(body?.error?.message || `HTTP ${status}`);
  if (status === 401) return new UserError("Apify rejected the API key. Check APIFY_TOKEN and APIFY_TOKEN_2 in Vercel.");
  if (status === 402 || /usage|credit|limit/i.test(msg)) return new UserError(`Apify refused the run: ${msg}. Check the Apify plan's monthly credit.`);
  return new Error(`Apify: ${msg}`);
}

/**
 * Saves what a platform reported for one clip. Returns true when its views went up. `handle` is the
 * poster's username: Instagram, TikTok and X report it, so it replaces whatever was saved (clips
 * submitted unchecked may hold the wrong one). YouTube reports only the channel's display name, so it
 * fills an empty handle and never overwrites one.
 *
 * Pay is capped once a campaign stops being live: views a clip gains while its campaign is a draft,
 * paused, past its end date, ended or archived go to uncountedViews, and viewsCount (what pays) stays.
 * If the campaign goes live again, growth from then on counts; what it gained while off still doesn't.
 */
async function saveStats(campaignId: string, sub: Sub, stats: { views?: unknown; likes?: unknown; thumbnail?: unknown; handle?: unknown; displayName?: unknown }) {
  const views = Math.max(0, Math.floor(Number(stats.views) || 0));
  const likes = Math.max(0, Math.floor(Number(stats.likes) || 0));
  const thumbnail = typeof stats.thumbnail === "string" ? stats.thumbnail : "";
  const handle = String(stats.handle ?? "").replace(/^@+/, "").toLowerCase();
  const fallback = String(stats.displayName ?? "");
  const rows = await db.$queryRaw<{ total: number }[]>`
    UPDATE "Submission" s
       SET "viewsCount" = CASE WHEN c.status = 'ACTIVE' AND (c."endsAt" IS NULL OR c."endsAt" > NOW())
                               THEN GREATEST(s."viewsCount" + s."uncountedViews", ${views}) - s."uncountedViews"
                               ELSE s."viewsCount" END,
           "uncountedViews" = CASE WHEN c.status = 'ACTIVE' AND (c."endsAt" IS NULL OR c."endsAt" > NOW())
                                   THEN s."uncountedViews"
                                   ELSE GREATEST(s."viewsCount" + s."uncountedViews", ${views}) - s."viewsCount" END,
           "likesCount" = GREATEST(s."likesCount", ${likes}),
           "thumbnailUrl" = COALESCE(NULLIF(${thumbnail}, ''), s."thumbnailUrl"),
           "creatorHandle" = CASE
               WHEN NULLIF(${handle}, '') IS NOT NULL AND LOWER(${handle}) <> ALL(${PLACEHOLDER_HANDLES}::text[]) THEN ${handle}
               WHEN NULLIF(${fallback}, '') IS NOT NULL
                AND (s."creatorHandle" IS NULL OR s."creatorHandle" = '' OR LOWER(s."creatorHandle") = ANY(${PLACEHOLDER_HANDLES}::text[]))
               THEN ${fallback} ELSE s."creatorHandle" END,
           "updatedAt" = NOW()
      FROM "Campaign" c
     WHERE s.id = ${sub.id} AND s."campaignId" = ${campaignId} AND c.id = s."campaignId"
     RETURNING s."viewsCount" + s."uncountedViews" AS total`;
  return Number(rows[0]?.total ?? 0) > totalViews(sub);
}

/** Everything a clip has been seen, including views that came after its campaign stopped being live. */
const totalViews = (s: { viewsCount: number; uncountedViews: number }) => s.viewsCount + s.uncountedViews;

const youtubeId = (url: string) => url.match(/(?:shorts\/|youtu\.be\/|[?&]v=|embed\/|live\/)([A-Za-z0-9_-]{11})/)?.[1] ?? null;
const tiktokId = (url: string) => url.match(/\/video\/(\d+)/)?.[1] ?? null;
const xPostId = (url: string) => url.match(/\/status(?:es)?\/(\d+)/)?.[1] ?? null;
/** A picture for an X post: the video's preview frame, else its first image. */
const xThumbnail = (item: any): string => {
  const media = Array.isArray(item.media) ? item.media : [];
  const first = media.find((m: any) => m && typeof m === "object") ?? {};
  const pick = [first.thumbnailUrl, first.previewUrl, first.preview_image_url, first.media_url_https, first.thumbnail, item.imageUrls?.[0]];
  return pick.find((u) => typeof u === "string" && /^https:\/\//.test(u)) ?? "";
};
const tiktokKey = (url: string) =>
  String(url || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[?#]/)[0].replace(/\/+$/, "");

/** YouTube's public view count from the video page, for when there's no API key or the quota ran out. */
async function youtubePageViews(id: string): Promise<{ views: number; thumbnail: string; displayName: string } | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${id}`, {
      signal: ctrl.signal,
      cache: "no-store",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: "CONSENT=YES+1",
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const at = html.indexOf('"videoDetails":{');
    const views = at < 0 ? 0 : Number(html.slice(at, at + 20_000).match(/"viewCount":"(\d+)"/)?.[1] ?? 0);
    // 0 means YouTube blocked the read (common from cloud servers), not that the video has no views.
    if (!views) return null;
    return { views, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, displayName: html.match(/"ownerChannelName":"([^"]+)"/)?.[1] ?? "" };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function syncYouTube(campaignId: string, subs: Sub[], out: SyncStart) {
  const byId = new Map<string, Sub[]>();
  for (const s of subs) {
    const id = youtubeId(s.originalUrl);
    if (!id) {
      out.unavailable++;
      continue;
    }
    byId.set(id, [...(byId.get(id) ?? []), s]);
  }
  const key = String(process.env.YOUTUBE_API_KEY || "").trim();
  const viaPage: string[] = [];
  const ids = [...byId.keys()];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    if (!key) {
      viaPage.push(...batch);
      continue;
    }
    const params = new URLSearchParams({ part: "statistics,snippet", id: batch.join(","), key });
    const res = await fetchJson(`https://www.googleapis.com/youtube/v3/videos?${params}`).catch(() => null);
    if (!res?.ok) {
      viaPage.push(...batch); // quota or network: read the pages for this batch instead
      continue;
    }
    const found = new Map<string, any>((res.body?.items ?? []).map((it: any) => [it.id, it]));
    for (const id of batch) {
      const item = found.get(id);
      for (const s of byId.get(id)!) {
        if (!item) {
          out.unavailable++; // deleted, private or a wrong id
          continue;
        }
        const thumbs = item.snippet?.thumbnails ?? {};
        const up = await saveStats(campaignId, s, {
          views: item.statistics?.viewCount,
          likes: item.statistics?.likeCount,
          thumbnail: (thumbs.high || thumbs.medium || thumbs.default || {}).url,
          displayName: item.snippet?.channelTitle,
        });
        if (up) out.updated++;
      }
    }
  }
  // Pages: four at a time.
  const queue = [...viaPage];
  await Promise.all(
    Array.from({ length: Math.min(4, queue.length) }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        const meta = await youtubePageViews(id);
        for (const s of byId.get(id)!) {
          if (!meta) out.failed++;
          else if (await saveStats(campaignId, s, meta)) out.updated++;
        }
      }
    }),
  );
}

async function startRun(platform: ApifyPlatform, subs: Sub[]): Promise<SyncRun> {
  const input =
    platform === "INSTAGRAM_REELS"
      ? (() => {
          const urls = subs.map((s) => `https://www.instagram.com/reel/${instagramShortcode(s.originalUrl)}/`);
          return { username: urls, resultsLimit: urls.length };
        })()
      : platform === "X_VIDEOS"
        ? { tweetIds: subs.map((s) => xPostId(s.originalUrl)), maxItems: subs.length }
        : { postURLs: subs.map((s) => s.originalUrl), resultsPerPage: subs.length, shouldDownloadVideos: false, shouldDownloadCovers: false };
  const actor = platform === "INSTAGRAM_REELS" ? IG_ACTOR : platform === "X_VIDEOS" ? X_ACTOR : TT_ACTOR;
  const res = await withApifyKey("sync", (token) =>
    fetchJson(`${APIFY}/acts/${actor}/runs?token=${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  if (!res.ok || !res.body?.data?.id) throw apifyProblem(res.status, res.body);
  return { platform, runId: String(res.body.data.id), ids: subs.map((s) => s.id) };
}

/**
 * Starts a view refresh for a campaign, or for some of its clips. YouTube is done before this
 * returns; Instagram and TikTok come back as Apify runs to follow with checkViewSyncRun.
 */
export async function startViewSync(campaignId: string, mode: SyncMode, ids?: string[]): Promise<SyncStart> {
  const campaign = await db.campaign.findUnique({ where: { id: campaignId }, select: { status: true } });
  if (!campaign) throw new UserError("That campaign no longer exists.");
  const picked = ids?.length ? ids.slice(0, MAX_PER_RUN) : null;
  const rows: (Sub & { createdAt: Date; updatedAt: Date })[] = await db.submission.findMany({
    where: { campaignId, status: { notIn: ["REJECTED", "DELETED"] }, ...(picked ? { id: { in: picked } } : {}) },
    select: { id: true, originalUrl: true, platform: true, viewsCount: true, uncountedViews: true, createdAt: true, updatedAt: true },
  });

  // Smart mode only applies to whole-campaign syncs; refreshing chosen clips always runs.
  const smart = mode === "smart" && !picked;
  const out: SyncStart = { total: 0, skipped: 0, skippedReasons: { ended: 0, old: 0, recent: 0 }, updated: 0, unavailable: 0, failed: 0, runs: [], notes: [] };
  let todo: Sub[] = rows;
  if (smart && (campaign.status === "CLOSED" || campaign.status === "ARCHIVED")) {
    out.skippedReasons.ended = rows.length;
    todo = [];
  } else if (smart) {
    const now = Date.now();
    todo = rows.filter((r) => {
      if (totalViews(r) <= 0) return true;
      if (now - r.createdAt.getTime() > SMART_MAX_AGE_DAYS * 86_400_000) return (out.skippedReasons.old++, false);
      if (now - r.updatedAt.getTime() < SMART_RECENT_HOURS * 3_600_000) return (out.skippedReasons.recent++, false);
      return true;
    });
  }
  out.skipped = rows.length - todo.length;
  out.total = todo.length;

  const yt: Sub[] = [];
  const ig: Sub[] = [];
  const tt: Sub[] = [];
  const xs: Sub[] = [];
  for (const s of todo) {
    const u = s.originalUrl.toLowerCase();
    if (u.includes("youtube.com") || u.includes("youtu.be")) yt.push(s);
    else if (u.includes("instagram.com") && instagramShortcode(s.originalUrl)) ig.push(s);
    else if (u.includes("tiktok.com")) tt.push(s);
    else if ((u.includes("x.com/") || u.includes("twitter.com/")) && xPostId(s.originalUrl)) xs.push(s);
    else out.unavailable++; // Facebook, Threads: no reader for these yet
  }

  const apify = [
    ["INSTAGRAM_REELS", ig],
    ["TIKTOK", tt],
    ["X_VIDEOS", xs],
  ] as const;
  let needsApify = ig.length + tt.length + xs.length > 0;
  if (needsApify && !apifyTokens().length) {
    out.failed += ig.length + tt.length + xs.length;
    out.notes.push("APIFY_TOKEN isn't set in Vercel, so Instagram, TikTok and X views can't be refreshed.");
  } else if (needsApify) {
    const budget = await apifyAllows("sync");
    if (!budget.ok) {
      out.failed += ig.length + tt.length + xs.length;
      out.notes.push(apifyStopNote("sync", budget.usage));
      needsApify = false;
    }
  }
  await Promise.all([
    syncYouTube(campaignId, yt, out),
    ...(needsApify && apifyTokens().length
      ? apify.map(async ([platform, list]) => {
          for (let i = 0; i < list.length; i += MAX_PER_RUN) out.runs.push(await startRun(platform, list.slice(i, i + MAX_PER_RUN)));
        })
      : []),
  ]);
  return out;
}

/** Whether a started Apify run has finished; when it has, saves the views it found. */
export async function checkViewSyncRun(campaignId: string, run: SyncRun): Promise<RunCheck> {
  if (!/^[A-Za-z0-9]{8,40}$/.test(run.runId)) throw new UserError("That refresh can't be found.");
  // A run can only be read with the key of the account that started it, so try each in turn.
  let token = "";
  let status: Awaited<ReturnType<typeof fetchJson>> = { ok: false, status: 401, body: null };
  for (token of apifyTokens()) {
    status = await fetchJson(`${APIFY}/actor-runs/${run.runId}?token=${token}`);
    if (status.ok) break;
  }
  if (!status.ok) throw apifyProblem(status.status, status.body);
  const state = String(status.body?.data?.status ?? "");
  if (state === "READY" || state === "RUNNING" || state === "TIMING-OUT" || state === "ABORTING") return { state: "running" };

  // Finished, failed, timed out or aborted: save whatever the run collected.
  const datasetId = String(status.body?.data?.defaultDatasetId ?? "");
  const data = datasetId ? await fetchJson(`${APIFY}/datasets/${datasetId}/items?clean=true&token=${token}`, {}, 30_000) : null;
  const items: any[] = Array.isArray(data?.body) ? data.body : [];
  const subs: Sub[] = await db.submission.findMany({
    where: { campaignId, id: { in: run.ids.slice(0, MAX_PER_RUN) } },
    select: { id: true, originalUrl: true, platform: true, viewsCount: true, uncountedViews: true },
  });

  let updated = 0;
  const seen = new Set<string>();
  if (run.platform === "INSTAGRAM_REELS") {
    const byCode = new Map(subs.map((s) => [instagramShortcode(s.originalUrl), s]));
    for (const item of items) {
      const code = item.shortCode || item.shortcode || instagramShortcode(String(item.url || item.inputUrl || ""));
      const sub = code && byCode.get(code);
      if (!sub || seen.has(sub.id) || item.error) continue;
      seen.add(sub.id);
      const views = item.videoPlayCount ?? item.playsCount ?? item.videoViewCount ?? item.viewCount ?? item.playCount;
      if (await saveStats(campaignId, sub, { views, likes: item.likesCount ?? item.likeCount, thumbnail: item.displayUrl || item.thumbnailUrl, handle: item.ownerUsername })) updated++;
    }
  } else if (run.platform === "X_VIDEOS") {
    const byId = new Map(subs.map((s) => [xPostId(s.originalUrl), s]));
    for (const item of items) {
      const id = String(item.id ?? item.tweetId ?? xPostId(String(item.url || item.tweetUrl || "")) ?? "");
      const sub = id ? byId.get(id) : undefined;
      if (!sub || seen.has(sub.id) || item.error) continue;
      seen.add(sub.id);
      const stats = {
        views: item.viewCount ?? item.views,
        likes: item.likeCount,
        thumbnail: xThumbnail(item),
        handle: item.authorUsername ?? item.author?.username ?? item.author?.userName,
      };
      if (await saveStats(campaignId, sub, stats)) updated++;
    }
  } else {
    const byKey = new Map<string, Sub>();
    for (const s of subs) {
      const id = tiktokId(s.originalUrl);
      byKey.set(id ? `id:${id}` : `url:${tiktokKey(s.originalUrl)}`, s);
    }
    for (const item of items) {
      const sub = (item.id && byKey.get(`id:${item.id}`)) || byKey.get(`url:${tiktokKey(item.submittedVideoUrl || item.webVideoUrl || "")}`);
      if (!sub || seen.has(sub.id) || item.error) continue;
      seen.add(sub.id);
      const stats = {
        views: item.playCount ?? item.videoMeta?.playCount,
        likes: item.diggCount,
        thumbnail: item.videoMeta?.coverUrl || item.covers?.default,
        handle: item.authorMeta?.name || item.authorMeta?.uniqueId,
      };
      if (await saveStats(campaignId, sub, stats)) updated++;
    }
  }
  const name = { INSTAGRAM_REELS: "Instagram", TIKTOK: "TikTok", X_VIDEOS: "X" }[run.platform];
  const note = state === "SUCCEEDED" ? undefined : `The ${name} refresh stopped early on Apify (${state.toLowerCase()}).`;
  return { state: "done", updated, unavailable: Math.max(0, subs.length - seen.size), note };
}
