/* eslint-disable @typescript-eslint/no-explicit-any */
// Reads bios the same way the Viralytics bot does (src/modules/accounts/services/profileLookup.ts).
// Keep the two in step when either changes.
//   Instagram and TikTok: Apify.
//   YouTube: the Data API, or the channel page without a key.
import "server-only";
import type { ConnectableKey as ConnectablePlatform } from "@/lib/platforms";

export interface ProfileInfo {
  found: boolean;
  bio: string;
  followers: number | null;
  displayName: string | null;
  isPrivate: boolean;
  /** Set when the lookup itself failed (network, Apify credit…) rather than the profile missing. */
  error?: string;
}

const notFound = (): ProfileInfo => ({ found: false, bio: "", followers: null, displayName: null, isPrivate: false });
const count = (n: unknown) => (n === null || n === undefined || n === "" || !Number.isFinite(Number(n)) ? null : Number(n));

async function fetchWithTimeout(url: string, init: RequestInit, ms: number) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// At most 2 lookups at a time, so a burst of "Check my bio" clicks doesn't fan out into many paid Apify runs.
let active = 0;
const waiting: Array<() => void> = [];
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= 2) await new Promise<void>((resolve) => waiting.push(resolve));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

async function runApify(actor: string, input: unknown): Promise<any[]> {
  const token = String(process.env.APIFY_TOKEN || "").trim();
  if (!token) throw new Error("APIFY_TOKEN is not set");
  const res = await fetchWithTimeout(
    `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?timeout=90&token=${token}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) },
    100_000,
  );
  const body: any = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Apify ${actor}: ${body?.error?.message || `HTTP ${res.status}`}`);
  return Array.isArray(body) ? body : [];
}

async function lookupInstagram(handle: string): Promise<ProfileInfo> {
  const items = await runApify("apify~instagram-profile-scraper", { usernames: [handle] });
  const p = items.find((i) => String(i.username || "").toLowerCase() === handle) || items[0];
  if (!p || p.error || !p.username) return notFound();
  return {
    found: true,
    bio: String(p.biography || ""),
    followers: count(p.followersCount),
    displayName: p.fullName || p.username || null,
    isPrivate: Boolean(p.private),
  };
}

async function lookupTikTok(handle: string): Promise<ProfileInfo> {
  const items = await runApify("clockworks~tiktok-profile-scraper", {
    profiles: [handle],
    resultsPerPage: 1,
    shouldDownloadVideos: false,
    shouldDownloadCovers: false,
    shouldDownloadAvatars: false,
  });
  const meta = items.find((i) => i?.authorMeta)?.authorMeta;
  if (!meta) return notFound();
  return {
    found: true,
    bio: String(meta.signature || ""),
    followers: count(meta.fans),
    displayName: meta.nickName || meta.name || null,
    isPrivate: Boolean(meta.privateAccount),
  };
}

const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;

async function lookupYouTubeApi(handle: string, key: string): Promise<ProfileInfo> {
  const params = new URLSearchParams({ part: "snippet,statistics", key });
  if (CHANNEL_ID.test(handle)) params.set("id", handle);
  else params.set("forHandle", `@${handle}`);
  const res = await fetchWithTimeout(`https://www.googleapis.com/youtube/v3/channels?${params}`, {}, 15_000);
  const body: any = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`YouTube API: ${body?.error?.message || `HTTP ${res.status}`}`);
  const ch = body?.items?.[0];
  if (!ch) return notFound();
  return {
    found: true,
    bio: String(ch.snippet?.description || ""),
    followers: ch.statistics?.hiddenSubscriberCount ? null : count(ch.statistics?.subscriberCount),
    displayName: ch.snippet?.title || null,
    isPrivate: false,
  };
}

/** "1.2M subscribers" → 1200000. */
function parseCount(text?: string | null): number | null {
  const m = String(text || "").replace(/,/g, "").match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return null;
  const unit = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] || "").toUpperCase() as "K" | "M" | "B"] ?? 1;
  return Math.round(parseFloat(m[1]) * unit);
}

function decodeJsonString(s: string) {
  try {
    return JSON.parse(`"${s}"`) as string;
  } catch {
    return s;
  }
}

async function lookupYouTube(handle: string): Promise<ProfileInfo> {
  const key = String(process.env.YOUTUBE_API_KEY || "").trim();
  if (key) {
    try {
      return await lookupYouTubeApi(handle, key);
    } catch (err: any) {
      console.warn(`[accounts] YouTube API lookup failed, reading the channel page: ${err?.message || err}`);
    }
  }
  // The channel's About page carries the description and subscriber count. Channel IDs are case-sensitive.
  const path = CHANNEL_ID.test(handle) ? `channel/${handle}` : `@${handle}`;
  const res = await fetchWithTimeout(`https://www.youtube.com/${path}/about`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
      Cookie: "CONSENT=YES+1",
    },
  }, 20_000);
  if (res.status === 404) return notFound();
  const html = await res.text();
  const meta = html.match(/"channelMetadataRenderer":\{"title":"((?:[^"\\]|\\.)*)","description":"((?:[^"\\]|\\.)*)"/);
  const og = html.match(/<meta property="og:description" content="([^"]*)"/);
  if (!meta && !og) return notFound();
  const subs =
    html.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"/)?.[1] ||
    html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/)?.[1] ||
    html.match(/([\d.,]+[KMB]?)\s+subscribers/i)?.[1];
  return {
    found: true,
    bio: meta ? decodeJsonString(meta[2]) : og![1],
    followers: parseCount(subs),
    displayName: meta ? decodeJsonString(meta[1]) : html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || null,
    isPrivate: false,
  };
}

/** Reads a public profile's bio and follower count. Never throws — failures come back in `error`. */
export async function lookupProfile(platform: ConnectablePlatform, handle: string): Promise<ProfileInfo> {
  return withSlot(async () => {
    try {
      if (platform === "INSTAGRAM_REELS") return await lookupInstagram(handle);
      if (platform === "TIKTOK") return await lookupTikTok(handle);
      return await lookupYouTube(handle);
    } catch (err: any) {
      const message = err?.name === "AbortError" ? "timed out" : err?.message || String(err);
      console.warn(`[accounts] Profile lookup failed for ${platform}/${handle}: ${message}`);
      return { ...notFound(), error: message };
    }
  });
}

// ── Instagram: which of these accounts posted a reel ─────────────────────────

/** The shortcode in an Instagram post or reel link (instagram.com/reel/<code>, /p/<code>, /tv/<code>). */
export const instagramShortcode = (link: string) => link.match(/\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/)?.[1] ?? null;

/** `failed` is set when Instagram or Apify didn't answer (our side), as opposed to the reel not saying who posted it. */
export type ReelOwner = { ok: true; owner: string | null } | { ok: false; error: string; failed?: string };

/**
 * Which of `handles` (lowercase, no @) posted this reel, or null for none of them, read through Apify.
 * Failures come back as `error`, never as "not theirs".
 */
export async function findInstagramReelOwner(url: string, shortcode: string, handles: string[]): Promise<ReelOwner> {
  return withSlot(async () => {
    try {
      const items = await runApify("apify~instagram-scraper", { directUrls: [url], resultsType: "posts", resultsLimit: 1, addParentData: false });
      const owner = String(items.find((i) => i?.ownerUsername)?.ownerUsername || "").toLowerCase();
      if (!owner) return { ok: false, error: "Instagram didn't say who posted this reel. Check it's public and try again in a minute." };
      return { ok: true, owner: handles.includes(owner) ? owner : null };
    } catch (err: any) {
      console.warn(`[clips] Instagram owner check failed for ${shortcode}: ${err?.name === "AbortError" ? "timed out" : err?.message || err}`);
      return { ok: false, error: "Instagram didn't answer.", failed: err?.name === "AbortError" ? "timed out" : String(err?.message || err) };
    }
  });
}
