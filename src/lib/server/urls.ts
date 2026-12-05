import "server-only";
import type { PlatformKey } from "@/lib/platforms";

// Ported from the bot (src/services/urlValidator.ts). The normalized URL is the duplicate key
// (unique per campaign), so it must match the bot's output exactly.
type Config = { platform: PlatformKey; hostnames: string[]; pathPattern: RegExp; normalize: (url: URL, m: RegExpMatchArray) => string };

const CONFIGS: Config[] = [
  {
    platform: "INSTAGRAM_REELS",
    hostnames: ["instagram.com", "www.instagram.com", "m.instagram.com", "instagr.am"],
    pathPattern: /^\/(?:[A-Za-z0-9_.]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/,
    normalize: (_u, m) => `https://www.instagram.com/reel/${m[2]}`,
  },
  {
    platform: "TIKTOK",
    hostnames: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com", "m.tiktok.com"],
    pathPattern: /\/@[^/]+\/video\/(\d+)|\/v\/(\d+)|\/t\/([A-Za-z0-9_-]+)|\/([A-Za-z0-9_-]+)/,
    normalize: (url, m) => {
      const videoId = m[1] || m[2];
      if (videoId) return `https://www.tiktok.com/video/${videoId}`;
      if (url.hostname === "vm.tiktok.com") return `https://vm.tiktok.com${url.pathname}`;
      return `https://www.tiktok.com${url.pathname}`;
    },
  },
  {
    platform: "YOUTUBE_SHORTS",
    hostnames: ["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"],
    pathPattern: /\/shorts\/([A-Za-z0-9_-]+)/,
    normalize: (_u, m) => `https://www.youtube.com/shorts/${m[1]}`,
  },
  {
    platform: "FACEBOOK_REELS",
    hostnames: ["facebook.com", "www.facebook.com", "fb.com", "www.fb.com", "m.facebook.com", "fb.watch"],
    pathPattern: /\/(reel|reels|watch)\/(\d+)|\/reel\/([A-Za-z0-9_-]+)/,
    normalize: (_u, m) => `https://www.facebook.com/reel/${m[2] || m[3]}`,
  },
  {
    platform: "X_VIDEOS",
    hostnames: ["twitter.com", "www.twitter.com", "x.com", "www.x.com"],
    pathPattern: /\/([A-Za-z0-9_]+)\/status\/(\d+)/,
    normalize: (_u, m) => `https://x.com/${m[1]}/status/${m[2]}`,
  },
  {
    platform: "THREADS",
    hostnames: ["threads.net", "www.threads.net"],
    pathPattern: /\/@([^/]+)\/post\/([A-Za-z0-9_-]+)/,
    normalize: (_u, m) => `https://www.threads.net/@${m[1]}/post/${m[2]}`,
  },
];

export type ParsedVideoUrl = { ok: true; platform: PlatformKey; normalizedUrl: string; url: string } | { ok: false; error: string };

export function parseVideoUrl(input: string): ParsedVideoUrl {
  let s = String(input || "").trim();
  if (!s) return { ok: false, error: "Paste the link to your video." };
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return { ok: false, error: "That doesn't look like a link." };
  }
  const host = url.hostname.replace(/^www\./, "");
  for (const c of CONFIGS) {
    if (!c.hostnames.some((h) => host === h.replace(/^www\./, "") || url.hostname === h)) continue;
    const m = url.pathname.match(c.pathPattern);
    if (!m) return { ok: false, error: "That link doesn't point to one video. Open the video, tap Share, copy the link and paste it here." };
    return { ok: true, platform: c.platform, normalizedUrl: c.normalize(url, m), url: url.toString() };
  }
  return { ok: false, error: "We support Instagram Reels, TikTok, YouTube Shorts, Facebook Reels, X and Threads links." };
}

export type VideoMeta = { ownerHandle: string | null; ownerName: string | null; thumbnailUrl: string | null };

/** Owner and thumbnail from the platforms' free oEmbed endpoints (TikTok, YouTube). Never throws. */
export async function videoMeta(platform: PlatformKey, url: string): Promise<VideoMeta> {
  const none = { ownerHandle: null, ownerName: null, thumbnailUrl: null };
  const endpoint =
    platform === "TIKTOK"
      ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
      : platform === "YOUTUBE_SHORTS"
        ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`
        : null;
  if (!endpoint) return none;
  try {
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return none;
    const body = (await res.json()) as { author_url?: string; author_name?: string; author_unique_id?: string; thumbnail_url?: string };
    const fromUrl = body.author_url?.match(/\/@([^/?#]+)/)?.[1] ?? null;
    return {
      ownerHandle: (body.author_unique_id || fromUrl || null)?.toLowerCase() ?? null,
      ownerName: body.author_name ?? null,
      thumbnailUrl: body.thumbnail_url ?? null,
    };
  } catch {
    return none;
  }
}
