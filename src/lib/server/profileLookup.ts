/* eslint-disable @typescript-eslint/no-explicit-any */
// Ported from the Viralytics bot (src/modules/accounts/services/profileLookup.ts) so the site reads
// bios the same way the bot does. Keep the two in step when either changes.
import "server-only";
import crypto from 'node:crypto';
import type { ConnectableKey as ConnectablePlatform } from '@/lib/platforms';

const logger = { warn: (msg: string) => console.warn(msg) };

export interface ProfileInfo {
  found: boolean;
  bio: string;
  followers: number | null;
  displayName: string | null;
  isPrivate: boolean;
  /** Set when the lookup itself failed (network, Apify credit…) rather than the profile missing. */
  error?: string;
  /** Extra guidance shown when the profile can't be read (e.g. Instagram personal accounts). */
  hint?: string;
}

const env = (k: string) => String(process.env[k] || '').trim();

// ── Instagram: Meta Business Discovery (official, free) ──────────────────────
// Your own Instagram Business/Creator account (META_IG_BUSINESS_ID) looks up other
// Creator/Business accounts by username and returns their bio + follower count.
// Off unless INSTAGRAM_LOOKUP=meta: Instagram is read from its public page until the Meta app is approved.
const metaConfigured = () => env('INSTAGRAM_LOOKUP') === 'meta' && Boolean(env('META_ACCESS_TOKEN') && env('META_IG_BUSINESS_ID'));

/** True when Instagram lookups are free (Meta), so they needn't count against a member's paid lookups. */
export const instagramLookupIsFree = metaConfigured;

async function lookupInstagramMeta(handle: string): Promise<ProfileInfo> {
  const token = env('META_ACCESS_TOKEN');
  const version = env('META_GRAPH_VERSION') || 'v21.0';
  const fields = `business_discovery.username(${handle}){username,name,biography,followers_count}`;
  const params = new URLSearchParams({ fields, access_token: token });
  const secret = env('META_APP_SECRET');
  if (secret) params.set('appsecret_proof', crypto.createHmac('sha256', secret).update(token).digest('hex'));

  const res = await fetchWithTimeout(`https://graph.facebook.com/${version}/${env('META_IG_BUSINESS_ID')}?${params}`, {}, 20_000);
  const body: any = await res.json().catch(() => null);
  const err = body?.error;
  if (err) {
    // 110 / 2207013: username not found OR it's a personal account (Business Discovery can't see those)
    if (err.code === 110 || err.error_subcode === 2207013 || /cannot be found|not.*business/i.test(err.message || '')) {
      return {
        found: false,
        bio: '',
        followers: null,
        displayName: null,
        isPrivate: false,
        hint: 'Instagram only lets us check **Creator** or **Business** accounts. In Instagram go to Settings → Account type and tools → Switch to professional account (free, takes a minute), then try again.',
      };
    }
    if (err.code === 190) throw new Error('The Meta access token is invalid or expired (META_ACCESS_TOKEN). Staff need to renew it.');
    if (err.code === 4 || err.code === 17 || err.code === 32 || err.code === 613) throw new Error('Instagram is rate-limiting checks right now. Try again in a few minutes.');
    throw new Error(`Instagram check failed: ${err.message || 'unknown error'}`);
  }
  const p = body?.business_discovery;
  if (!p) return { found: false, bio: '', followers: null, displayName: null, isPrivate: false };
  return {
    found: true,
    bio: String(p.biography || ''),
    followers: Number.isFinite(Number(p.followers_count)) ? Number(p.followers_count) : null,
    displayName: p.name || p.username || null,
    isPrivate: false,
  };
}

// ── YouTube: Data API v3 (official, 1 quota unit per lookup) ─────────────────
async function lookupYouTubeApi(handle: string): Promise<ProfileInfo> {
  const isChannelId = /^UC[A-Za-z0-9_-]{22}$/.test(handle);
  const params = new URLSearchParams({ part: 'snippet,statistics', key: env('YOUTUBE_API_KEY') });
  if (isChannelId) params.set('id', handle);
  else params.set('forHandle', `@${handle}`);
  const res = await fetchWithTimeout(`https://www.googleapis.com/youtube/v3/channels?${params}`, {}, 15_000);
  const body: any = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`YouTube API error: ${body?.error?.message || `HTTP ${res.status}`}`);
  const ch = body?.items?.[0];
  if (!ch) return { found: false, bio: '', followers: null, displayName: null, isPrivate: false };
  const subs = ch.statistics?.hiddenSubscriberCount ? null : Number(ch.statistics?.subscriberCount);
  return {
    found: true,
    bio: String(ch.snippet?.description || ''),
    followers: Number.isFinite(subs as number) ? (subs as number) : null,
    displayName: ch.snippet?.title || null,
    isPrivate: false,
  };
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const LOOKUP_TIMEOUT_MS = 60_000;

// At most 2 profile lookups at a time: keeps memory/CPU flat on Render's free tier and
// stops a burst of "Verify" clicks from fanning out into many paid Apify runs.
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

async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = LOOKUP_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function parseCount(text?: string | null): number | null {
  if (!text) return null;
  const m = String(text).replace(/,/g, '').match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return null;
  let n = parseFloat(m[1]);
  const unit = (m[2] || '').toUpperCase();
  if (unit === 'K') n *= 1_000;
  if (unit === 'M') n *= 1_000_000;
  if (unit === 'B') n *= 1_000_000_000;
  return Math.round(n);
}

function decodeJsonString(s: string) {
  try {
    return JSON.parse(`"${s}"`) as string;
  } catch {
    return s;
  }
}

async function runApify(actor: string, input: unknown): Promise<any[]> {
  const token = String(process.env.APIFY_TOKEN || '').trim();
  if (!token) throw new Error('APIFY_TOKEN is not set, so this platform cannot be checked right now.');
  const res = await fetchWithTimeout(
    `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?timeout=90&token=${token}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) },
    100_000
  );
  const body: any = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = body?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Profile check service error: ${msg}`);
  }
  return Array.isArray(body) ? body : [];
}

// ── Free bio checks: the public profile pages ───────────────────────────────
// Bios and follower counts come from the same public pages a logged-out visitor sees. Instagram and
// TikTok often refuse those pages to cloud servers, so Apify reads the bio when they do (about a cent a
// check). BIO_LOOKUP_APIFY=0 turns that backup off.
const apifyForBios = () => env('BIO_LOOKUP_APIFY') !== '0';

const notFound = (): ProfileInfo => ({ found: false, bio: '', followers: null, displayName: null, isPrivate: false });
const count = (n: unknown) => (n === null || n === undefined || n === '' || !Number.isFinite(Number(n)) ? null : Number(n));

/** The data of each query result an instagram.com page embeds in its JSON scripts (as Instaloader reads them). */
function* embeddedQueryData(node: any): Generator<any> {
  if (Array.isArray(node)) {
    for (const v of node) yield* embeddedQueryData(v);
    return;
  }
  if (!node || typeof node !== 'object') return;
  const result = node.__bbox && typeof node.__bbox === 'object' ? node.__bbox.result : null;
  if (result && result.data && typeof result.data === 'object') yield result.data;
  for (const v of Object.values(node)) yield* embeddedQueryData(v);
}

/** Instagram's public profile page. Throws when the page can't be read, so a block is never taken for "not found". */
async function instagramPage(handle: string): Promise<ProfileInfo> {
  const res = await fetchWithTimeout(`https://www.instagram.com/${encodeURIComponent(handle)}/`, {
    redirect: 'manual',
    // Instagram embeds the profile only when the request looks like a browser opening the page.
    headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.8', 'Sec-Fetch-Dest': 'document', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Site': 'none' },
  }, 15_000);
  if (res.status === 404) return notFound();
  if (res.status !== 200) throw new Error(`Instagram's page answered HTTP ${res.status}${res.headers.get('location') ? ` (to ${res.headers.get('location')})` : ''}`);
  const html = await res.text();
  let embedded = false;
  const user: any = {};
  for (const m of html.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let json: unknown;
    try {
      json = JSON.parse(m[1]);
    } catch {
      continue;
    }
    for (const data of embeddedQueryData(json)) {
      embedded = true;
      Object.assign(user, data.xig_user_by_username || {});
    }
  }
  if (!user.pk) {
    // A username that doesn't exist gets Instagram's error page, which embeds no profile query.
    if (embedded || html.includes('PolarisErrorRoot')) return notFound();
    throw new Error("Instagram's page had no profile data in it");
  }
  return {
    found: true,
    bio: String(user.biography || ''),
    followers: count(user.follower_count ?? user.edge_followed_by?.count),
    displayName: user.full_name || user.username || null,
    isPrivate: Boolean(user.is_private),
  };
}

/** tikwm.com, a free TikTok mirror. Throws unless it answers with the profile. */
async function tiktokTikwm(handle: string): Promise<ProfileInfo> {
  const res = await fetchWithTimeout(`https://www.tikwm.com/api/user/info?unique_id=${encodeURIComponent(handle)}`, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 15_000);
  const body: any = await res.json().catch(() => null);
  if (body?.code !== 0 || !body.data?.user) throw new Error(`tikwm answered HTTP ${res.status}${body?.msg ? `: ${body.msg}` : ''}`);
  return {
    found: true,
    bio: String(body.data.user.signature || ''),
    followers: count(body.data.stats?.followerCount),
    displayName: body.data.user.nickname || body.data.user.uniqueId || null,
    isPrivate: Boolean(body.data.user.privateAccount),
  };
}

/** TikTok's public profile page, which carries the profile in its rehydration data. */
async function tiktokPage(handle: string): Promise<ProfileInfo> {
  const res = await fetchWithTimeout(`https://www.tiktok.com/@${encodeURIComponent(handle)}`, {
    headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
  }, 15_000);
  const html = await res.text();
  const script = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (!script) throw new Error(`TikTok's page answered HTTP ${res.status} without profile data`);
  const detail: any = JSON.parse(script[1])?.__DEFAULT_SCOPE__?.['webapp.user-detail'];
  const user = detail?.userInfo?.user;
  if (!user?.uniqueId) {
    // TikTok sets a non-zero status code for usernames that don't exist.
    if (detail && Number(detail.statusCode) !== 0) return notFound();
    throw new Error("TikTok's page had no profile data in it");
  }
  return {
    found: true,
    bio: String(user.signature || ''),
    followers: count(detail.userInfo.stats?.followerCount),
    displayName: user.nickname || user.uniqueId || null,
    isPrivate: Boolean(user.privateAccount),
  };
}

/** Tries each free source in turn, then Apify unless BIO_LOOKUP_APIFY=0. */
async function freeFirst(platform: string, handle: string, free: Array<(h: string) => Promise<ProfileInfo>>, apify: (h: string) => Promise<ProfileInfo>) {
  const failures: string[] = [];
  for (const source of free) {
    try {
      return await source(handle);
    } catch (err: any) {
      failures.push(err?.name === 'AbortError' ? `${source.name} timed out` : err?.message || String(err));
    }
  }
  logger.warn(`[accounts] Free ${platform} lookups failed for ${handle}: ${failures.join('; ')}`);
  if (!apifyForBios()) throw new Error(`${platform} couldn't be read right now (${failures.join('; ')})`);
  return apify(handle);
}

async function instagramApify(handle: string): Promise<ProfileInfo> {
  const items = await runApify('apify~instagram-profile-scraper', { usernames: [handle] });
  const p = items.find((i) => String(i.username || '').toLowerCase() === handle) || items[0];
  if (!p || p.error || !p.username) return notFound();
  return {
    found: true,
    bio: String(p.biography || ''),
    followers: count(p.followersCount),
    displayName: p.fullName || p.username || null,
    isPrivate: Boolean(p.private),
  };
}

async function tiktokApify(handle: string): Promise<ProfileInfo> {
  const items = await runApify('clockworks~tiktok-profile-scraper', {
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
    bio: String(meta.signature || ''),
    followers: count(meta.fans),
    displayName: meta.nickName || meta.name || null,
    isPrivate: Boolean(meta.privateAccount),
  };
}

async function lookupInstagram(handle: string): Promise<ProfileInfo> {
  // Meta Business Discovery when INSTAGRAM_LOOKUP=meta; otherwise the public page.
  if (metaConfigured()) return lookupInstagramMeta(handle);
  return freeFirst('Instagram', handle, [instagramPage], instagramApify);
}

async function lookupTikTok(handle: string): Promise<ProfileInfo> {
  return freeFirst('TikTok', handle, [tiktokTikwm, tiktokPage], tiktokApify);
}

async function lookupYouTube(handle: string): Promise<ProfileInfo> {
  if (env('YOUTUBE_API_KEY')) {
    try {
      return await lookupYouTubeApi(handle);
    } catch (err: any) {
      logger.warn(`[accounts] YouTube API lookup failed, falling back to the channel page: ${err?.message || err}`);
    }
  }
  // Fallback: the channel's About page carries the description and subscriber count.
  // Channel IDs (UC + 22 chars) are case-sensitive and kept as-is; everything else is an @handle.
  const path = /^UC[A-Za-z0-9_-]{22}$/.test(handle) ? `channel/${handle}` : `@${handle}`;
  const res = await fetchWithTimeout(`https://www.youtube.com/${path}/about`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'CONSENT=YES+1' },
  }, 20_000);
  if (res.status === 404) return { found: false, bio: '', followers: null, displayName: null, isPrivate: false };
  const html = await res.text();
  const meta = html.match(/"channelMetadataRenderer":\{"title":"((?:[^"\\]|\\.)*)","description":"((?:[^"\\]|\\.)*)"/);
  const og = html.match(/<meta property="og:description" content="([^"]*)"/);
  const title = meta ? decodeJsonString(meta[1]) : (html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || null;
  const bio = meta ? decodeJsonString(meta[2]) : og ? og[1] : '';
  const subsLabel =
    (html.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"/) || [])[1] ||
    (html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/) || [])[1] ||
    (html.match(/([\d.,]+[KMB]?)\s+subscribers/i) || [])[1];
  if (!meta && !og) return { found: false, bio: '', followers: null, displayName: null, isPrivate: false };
  return { found: true, bio, followers: parseCount(subsLabel), displayName: title, isPrivate: false };
}

// ── Instagram: which of these accounts posted a reel ─────────────────────────

/** The shortcode in an Instagram post or reel link (instagram.com/reel/<code>, /p/<code>, /tv/<code>). */
export const instagramShortcode = (link: string) => link.match(/\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/)?.[1] ?? null;

/** How many of an account's latest posts are searched for the reel. A clip is submitted soon after it's posted. */
const RECENT_POSTS = 50;

export type ReelOwner = { ok: true; owner: string | null } | { ok: false; error: string };

/**
 * Which of `handles` (lowercase, no @) posted the reel with this shortcode, or null for none of them.
 * With Meta credentials it searches each account's latest posts through Business Discovery (official,
 * free); otherwise it asks Apify who owns the post. Failures come back as `error`, never as "not theirs".
 */
/**
 * Recent posts already fetched for each handle during one batch of submissions, so a clipper pasting
 * many reels from one account costs one Instagram lookup instead of one per reel.
 */
export type RecentPostsCache = Map<string, Promise<Set<string>>>;

function recentShortcodes(handle: string, cache?: RecentPostsCache) {
  if (!cache) return recentShortcodesMeta(handle);
  let posts = cache.get(handle);
  if (!posts) {
    posts = recentShortcodesMeta(handle);
    cache.set(handle, posts);
    // A failed lookup isn't remembered, so the next reel in the batch tries again.
    posts.catch(() => cache.delete(handle));
  }
  return posts;
}

export async function findInstagramReelOwner(url: string, shortcode: string, handles: string[], cache?: RecentPostsCache): Promise<ReelOwner> {
  return withSlot(async () => {
    try {
      if (metaConfigured()) {
        for (const handle of handles) {
          if ((await recentShortcodes(handle, cache)).has(shortcode)) return { ok: true, owner: handle };
        }
        return { ok: true, owner: null };
      }
      const items = await runApify('apify~instagram-scraper', { directUrls: [url], resultsType: 'posts', resultsLimit: 1, addParentData: false });
      const owner = String(items.find((i) => i?.ownerUsername)?.ownerUsername || '').toLowerCase();
      if (!owner) return { ok: false, error: "Instagram didn't say who posted this reel. Check it's public and try again in a minute." };
      return { ok: true, owner: handles.includes(owner) ? owner : null };
    } catch (err: any) {
      const message = err?.name === 'AbortError' ? 'Instagram took too long to respond. Try again in a minute.' : err?.message || String(err);
      logger.warn(`[clips] Instagram owner check failed for ${shortcode}: ${message}`);
      return { ok: false, error: message };
    }
  });
}

/** Shortcodes of an Instagram Creator/Business account's latest posts, through Meta Business Discovery. */
async function recentShortcodesMeta(handle: string): Promise<Set<string>> {
  const token = env('META_ACCESS_TOKEN');
  const version = env('META_GRAPH_VERSION') || 'v21.0';
  const fields = `business_discovery.username(${handle}){media.limit(${RECENT_POSTS}){permalink}}`;
  const params = new URLSearchParams({ fields, access_token: token });
  const secret = env('META_APP_SECRET');
  if (secret) params.set('appsecret_proof', crypto.createHmac('sha256', secret).update(token).digest('hex'));

  const res = await fetchWithTimeout(`https://graph.facebook.com/${version}/${env('META_IG_BUSINESS_ID')}?${params}`, {}, 20_000);
  const body: any = await res.json().catch(() => null);
  const err = body?.error;
  if (err) {
    // The account went private or stopped being a Creator/Business account: it has no posts we can see.
    if (err.code === 110 || err.error_subcode === 2207013 || /cannot be found|not.*business/i.test(err.message || '')) return new Set();
    if (err.code === 190) throw new Error('The Meta access token is invalid or expired (META_ACCESS_TOKEN). Staff need to renew it.');
    if (err.code === 4 || err.code === 17 || err.code === 32 || err.code === 613) throw new Error('Instagram is rate-limiting checks right now. Try again in a few minutes.');
    throw new Error(`Instagram check failed: ${err.message || 'unknown error'}`);
  }
  const media: any[] = body?.business_discovery?.media?.data ?? [];
  return new Set(media.map((m) => instagramShortcode(String(m?.permalink || ''))).filter((c): c is string => Boolean(c)));
}

/** Reads a public profile's bio and follower count. Never throws — failures come back in `error`. */
export async function lookupProfile(platform: ConnectablePlatform, handle: string): Promise<ProfileInfo> {
  return withSlot(async () => {
    try {
      if (platform === 'INSTAGRAM_REELS') return await lookupInstagram(handle);
      if (platform === 'TIKTOK') return await lookupTikTok(handle);
      return await lookupYouTube(handle);
    } catch (err: any) {
      const message = err?.name === 'AbortError' ? 'The platform took too long to respond. Try again in a minute.' : err?.message || String(err);
      logger.warn(`[accounts] Profile lookup failed for ${platform}/${handle}: ${message}`);
      return { found: false, bio: '', followers: null, displayName: null, isPrivate: false, error: message };
    }
  });
}
