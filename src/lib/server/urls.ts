import "server-only";
import type { PlatformKey } from "@/lib/platforms";

export type VideoMeta = { ownerHandle: string | null; ownerName: string | null; thumbnailUrl: string | null };

/** Owner and thumbnail from the platforms' free oEmbed endpoints (TikTok, YouTube, X). Never throws. */
export async function videoMeta(platform: PlatformKey, url: string): Promise<VideoMeta> {
  const none = { ownerHandle: null, ownerName: null, thumbnailUrl: null };
  const endpoint =
    platform === "TIKTOK"
      ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
      : platform === "YOUTUBE_SHORTS"
        ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`
        : platform === "X_VIDEOS"
          ? `https://publish.twitter.com/oembed?omit_script=true&url=${encodeURIComponent(url)}`
          : null;
  if (!endpoint) return none;
  try {
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return none;
    const body = (await res.json()) as { author_url?: string; author_name?: string; author_unique_id?: string; thumbnail_url?: string };
    // TikTok and YouTube author links end in /@name; X's are twitter.com/name.
    const fromUrl = (platform === "X_VIDEOS" ? body.author_url?.match(/(?:twitter|x)\.com\/([A-Za-z0-9_]{1,15})/) : body.author_url?.match(/\/@([^/?#]+)/))?.[1] ?? null;
    return {
      ownerHandle: (body.author_unique_id || fromUrl || null)?.toLowerCase() ?? null,
      ownerName: body.author_name ?? null,
      thumbnailUrl: body.thumbnail_url ?? null,
    };
  } catch {
    return none;
  }
}
