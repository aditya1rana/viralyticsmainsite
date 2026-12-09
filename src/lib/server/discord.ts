import "server-only";
import { db } from "./db";
import { adminIds, guildId } from "./env";
import { isGoogleId } from "@/lib/identity";

const API = "https://discord.com/api/v10";

export type Embed = {
  title?: string;
  description?: string;
  url?: string;
  color?: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: { text: string };
  timestamp?: string;
};
export type DiscordMessage = { content?: string; embeds?: Embed[] };

export const COLORS = { signal: 0xff5a1f, good: 0x2fa866, bad: 0xc8456f, quiet: 0x6b6b6b } as const;

const token = () => String(process.env.DISCORD_BOT_TOKEN ?? "").trim();

/**
 * One call to Discord as the bot. Best effort: notifications must never break the page that sent
 * them, so failures are logged and reported as false. Nothing is sent when no bot token is set.
 */
export async function botApi(path: string, init: { method: string; body?: unknown; reason?: string }): Promise<Response | null> {
  const t = token();
  if (!t) return null;
  try {
    const res = await fetch(`${API}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bot ${t}`,
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(init.reason ? { "X-Audit-Log-Reason": encodeURIComponent(init.reason) } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) console.warn(`[discord] ${init.method} ${path} -> ${res.status}`);
    return res;
  } catch (err) {
    console.warn(`[discord] ${init.method} ${path}`, err);
    return null;
  }
}

/** Sends a direct message from the bot. People who block DMs from server members just don't get it. */
export async function sendDm(userId: string, message: DiscordMessage) {
  // Google accounts have no Discord to message.
  if (isGoogleId(userId)) return false;
  const channel = await botApi("/users/@me/channels", { method: "POST", body: { recipient_id: userId } });
  if (!channel?.ok) return false;
  const { id } = (await channel.json()) as { id: string };
  return Boolean((await botApi(`/channels/${id}/messages`, { method: "POST", body: message }))?.ok);
}

/** Posts in a server channel. */
export async function postToChannel(channelId: string | null | undefined, message: DiscordMessage) {
  if (!channelId) return false;
  return Boolean((await botApi(`/channels/${channelId}/messages`, { method: "POST", body: { ...message, allowed_mentions: { parse: [] } } }))?.ok);
}

/** DMs every admin. */
export async function dmAdmins(message: DiscordMessage) {
  await Promise.all([...adminIds()].map((id) => sendDm(id, message)));
}

/** The bot's log channels for this server, as set with its /config command. */
export async function logChannels() {
  return db.guildConfig.findUnique({
    where: { guildId: guildId() },
    select: { submissionLogChannelId: true, campaignLogChannelId: true, staffActionLogChannelId: true, applicationReviewChannelId: true },
  });
}
