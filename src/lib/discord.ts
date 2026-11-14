import { cacheLife } from "next/cache";
import { site } from "./site";

export type DiscordStats = { members: number; online: number; name: string } | null;

/**
 * Live member/online counts from the public Discord invite.
 * Cached for minutes; returns null when Discord is unreachable so callers
 * can fall back to the static "1,000+" figure instead of inventing one.
 */
export async function getDiscordStats(): Promise<DiscordStats> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(
      `https://discord.com/api/v10/invites/${site.discordInviteCode}?with_counts=true`,
      { headers: { accept: "application/json" }, signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      approximate_member_count?: unknown;
      approximate_presence_count?: unknown;
      guild?: { name?: unknown };
    };
    const members = data.approximate_member_count;
    const online = data.approximate_presence_count;
    if (typeof members !== "number" || typeof online !== "number") return null;
    return { members, online, name: typeof data.guild?.name === "string" ? data.guild.name : site.name };
  } catch {
    return null;
  }
}
