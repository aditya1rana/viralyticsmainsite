import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { guildId } from "./env";
import { SystemError, UserError } from "./result";
import { lookupProfile } from "./profileLookup";
import type { ConnectableKey } from "@/lib/platforms";
import { apifyAllows } from "./apifyBudget";

// Same rules as the bot (src/modules/accounts), so an account connected here works in Discord too.
export const MAX_ACCOUNTS_PER_USER = 15;
export const CODE_TTL_HOURS = 48;
export const VERIFY_COOLDOWN_SECONDS = 20;
export const REFRESH_COOLDOWN_MINUTES = 60;

/** Turns "@name", "name" or a profile link into the canonical handle the bot stores. */
export function parseHandle(platform: ConnectableKey, input: string): { handle: string; profileUrl: string } {
  let raw = String(input || "").trim();
  if (!raw) throw new UserError("Enter your username or profile link.");

  if (/^https?:\/\//i.test(raw) || /\.(com|be)\//i.test(raw)) {
    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    } catch {
      throw new UserError("That link doesn't look right. Paste your profile link or just your @username.");
    }
    const host = url.hostname.replace(/^(www\.|m\.)/, "");
    const parts = url.pathname.split("/").filter(Boolean);
    if (platform === "INSTAGRAM_REELS") {
      if (!host.endsWith("instagram.com")) throw new UserError("That isn't an Instagram link.");
      if (!parts[0] || ["p", "reel", "reels", "tv", "explore", "stories"].includes(parts[0])) {
        throw new UserError("Use your profile link (instagram.com/yourname), not a post link.");
      }
      raw = parts[0];
    } else if (platform === "TIKTOK") {
      if (!host.endsWith("tiktok.com")) throw new UserError("That isn't a TikTok link.");
      const at = parts.find((s) => s.startsWith("@"));
      if (!at) throw new UserError("Use your profile link (tiktok.com/@yourname).");
      raw = at;
    } else if (platform === "X_VIDEOS") {
      if (!["x.com", "twitter.com", "mobile.twitter.com"].includes(host)) throw new UserError("That isn't an X link.");
      if (parts[1] === "status") throw new UserError("Use your profile link (x.com/yourname), not a post link.");
      if (!parts[0] || ["i", "home", "search", "explore", "hashtag", "settings", "messages", "notifications"].includes(parts[0].toLowerCase())) {
        throw new UserError("Use your profile link (x.com/yourname).");
      }
      raw = parts[0];
    } else {
      if (!host.endsWith("youtube.com")) throw new UserError("That isn't a YouTube channel link.");
      if (parts[0]?.startsWith("@")) raw = parts[0];
      else if (parts[0] === "channel" && parts[1]) raw = parts[1];
      else throw new UserError("Use your channel link (youtube.com/@yourchannel).");
    }
  }

  raw = raw.replace(/^@+/, "").trim();
  const isYtChannelId = platform === "YOUTUBE_SHORTS" && /^UC[A-Za-z0-9_-]{22}$/.test(raw);
  const handle = isYtChannelId ? raw : raw.toLowerCase();
  const valid =
    platform === "INSTAGRAM_REELS"
      ? /^[a-z0-9._]{1,30}$/.test(handle)
      : platform === "TIKTOK"
        ? /^[a-z0-9._]{2,24}$/.test(handle)
        : platform === "X_VIDEOS"
          ? /^[a-z0-9_]{1,15}$/.test(handle)
          : isYtChannelId || /^[a-z0-9._-]{3,30}$/.test(handle);
  if (!valid) throw new UserError(`"${raw}" isn't a valid username.`);

  const profileUrl =
    platform === "INSTAGRAM_REELS"
      ? `https://www.instagram.com/${handle}/`
      : platform === "TIKTOK"
        ? `https://www.tiktok.com/@${handle}`
        : platform === "X_VIDEOS"
          ? `https://x.com/${handle}`
          : isYtChannelId
          ? `https://www.youtube.com/channel/${handle}`
          : `https://www.youtube.com/@${handle}`;
  return { handle, profileUrl };
}

/** Short, unambiguous code like VRL-7K2QX9 (no 0/O/1/I), the same format the bot issues. */
export function generateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "VRL-" + Array.from(crypto.randomBytes(6), (b) => alphabet[b % alphabet.length]).join("");
}

const freshExpiry = () => new Date(Date.now() + CODE_TTL_HOURS * 3600_000);

// Instagram, TikTok and X checks are paid Apify runs, so each member gets a small hourly budget
// (per server instance: a best-effort guard; the per-account cooldown is in the DB), and they stop
// altogether when the month's Apify credit is nearly used up.
const PAID_LOOKUPS_PER_HOUR = 10;
const paidLookups = new Map<string, number[]>();
async function takePaidLookup(userId: string, platform: string) {
  if (platform === "YOUTUBE_SHORTS") return;
  const now = Date.now();
  const recent = (paidLookups.get(userId) || []).filter((t) => now - t < 3600_000);
  if (recent.length >= PAID_LOOKUPS_PER_HOUR) {
    const mins = Math.ceil((3600_000 - (now - recent[0])) / 60_000);
    throw new UserError(`You've run a lot of account checks this hour. Try again in ${mins} min.`);
  }
  const budget = await apifyAllows("check");
  if (!budget.ok) {
    const when = budget.usage.resetsAt?.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    throw new UserError(`Instagram, TikTok and X account checks are paused for now${when ? ` until ${when}` : ""}. YouTube accounts can still be checked.`);
  }
  recent.push(now);
  paidLookups.set(userId, recent);
}

async function owned(accountId: string, userId: string) {
  const account = await db.socialAccount.findUnique({ where: { id: accountId } });
  if (!account || account.userId !== userId || account.guildId !== guildId()) throw new UserError("That account isn't on your profile.");
  return account;
}

/** Step 1: claim a handle and get a bio code. */
export async function startConnection(userId: string, platform: ConnectableKey, input: string, details: { niche: string; audience: string }) {
  const { handle, profileUrl } = parseHandle(platform, input);
  const gid = guildId();

  const existing = await db.socialAccount.findUnique({ where: { guildId_platform_handle: { guildId: gid, platform, handle } } });
  if (existing?.status === "VERIFIED") {
    if (existing.userId === userId) throw new UserError("This account is already connected to your profile.");
    throw new UserError("Another member has already connected this account. If it's yours, open a support ticket in Discord.");
  }

  const activeCount = await db.socialAccount.count({ where: { guildId: gid, userId, status: { not: "DISCONNECTED" } } });
  if (!existing || existing.userId !== userId || existing.status === "DISCONNECTED") {
    if (activeCount >= MAX_ACCOUNTS_PER_USER) throw new UserError(`You can connect up to ${MAX_ACCOUNTS_PER_USER} accounts. Disconnect one first.`);
  }

  const data = {
    userId,
    profileUrl,
    status: "PENDING" as const,
    verificationCode: generateCode(),
    codeExpiresAt: freshExpiry(),
    checkAttempts: 0,
    niche: details.niche,
    audience: details.audience,
  };
  if (!existing) return db.socialAccount.create({ data: { ...data, guildId: gid, platform, handle } });
  if (existing.userId === userId) return db.socialAccount.update({ where: { id: existing.id }, data });

  // A pending or disconnected claim by someone else: whoever proves the bio code wins.
  return db.$transaction(async (tx) => {
    await tx.campaignApplicationAccount.deleteMany({ where: { accountId: existing.id } });
    return tx.socialAccount.update({
      where: { id: existing.id },
      data: { ...data, followers: null, displayName: null, verifiedAt: null },
    });
  });
}

export type VerifyOutcome = { verified: true } | { verified: false; reason: string };

/** Step 2: read the bio and look for the code. */
export async function verifyAccount(accountId: string, userId: string): Promise<VerifyOutcome> {
  const account = await owned(accountId, userId);
  if (account.status === "VERIFIED") return { verified: true };
  if (account.status === "DISCONNECTED") throw new UserError("This account was disconnected. Connect it again to get a new code.");
  if (account.codeExpiresAt && account.codeExpiresAt < new Date()) {
    await db.socialAccount.update({ where: { id: account.id }, data: { verificationCode: generateCode(), codeExpiresAt: freshExpiry() } });
    throw new UserError("Your code expired, so we made a new one. Put the new code in your bio and check again.");
  }
  if (account.lastCheckedAt) {
    const wait = Math.ceil(VERIFY_COOLDOWN_SECONDS - (Date.now() - account.lastCheckedAt.getTime()) / 1000);
    if (wait > 0) throw new UserError(`Wait ${wait}s before checking again.`);
  }
  await takePaidLookup(userId, account.platform);

  await db.socialAccount.update({ where: { id: account.id }, data: { lastCheckedAt: new Date(), checkAttempts: { increment: 1 } } });
  const profile = await lookupProfile(account.platform as ConnectableKey, account.handle);
  if (profile.error) throw new SystemError(`Connecting ${account.platform} @${account.handle}: the bio check failed (${profile.error})`);
  if (!profile.found) {
    throw new UserError(`We couldn't find @${account.handle}. Check the spelling and make sure the account is public.`);
  }

  const code = account.verificationCode.toUpperCase().replace(/\s+/g, "");
  const bio = profile.bio.toUpperCase().replace(/\s+/g, "");
  if (!bio.includes(code)) {
    return { verified: false, reason: `The code isn't in @${account.handle}'s bio yet. Bios can take a minute to update after you save.` };
  }

  // Only verify if this member still holds the same claim (someone may have re-claimed it meanwhile).
  const updated = await db.socialAccount.updateMany({
    where: { id: account.id, userId, status: "PENDING", verificationCode: account.verificationCode },
    data: { status: "VERIFIED", verifiedAt: new Date(), codeExpiresAt: null, followers: profile.followers, displayName: profile.displayName },
  });
  if (updated.count === 0) throw new UserError("Another member just claimed this account. Connect it again to get a new code.");
  return { verified: true };
}

export async function refreshAccount(accountId: string, userId: string) {
  const account = await owned(accountId, userId);
  if (account.status !== "VERIFIED") throw new UserError("Only connected accounts can be refreshed.");
  if (account.lastCheckedAt && Date.now() - account.lastCheckedAt.getTime() < REFRESH_COOLDOWN_MINUTES * 60_000) {
    throw new UserError(`Follower counts refresh once an hour. Try again later.`);
  }
  await takePaidLookup(userId, account.platform);
  await db.socialAccount.update({ where: { id: account.id }, data: { lastCheckedAt: new Date() } });
  const profile = await lookupProfile(account.platform as ConnectableKey, account.handle);
  if (profile.error) throw new SystemError(`Refreshing ${account.platform} @${account.handle}: the profile check failed (${profile.error})`);
  if (!profile.found) throw new UserError(`We couldn't find @${account.handle}. If you changed its username, use Changed username? below.`);
  await db.socialAccount.update({
    where: { id: account.id },
    data: { followers: profile.followers, displayName: profile.displayName ?? account.displayName },
  });
}

export type RenameOutcome = { renamed: true; platform: ConnectableKey; from: string; to: string; followers: number | null } | { renamed: false; reason: string };

/**
 * A verified account whose username changed on the platform. The new username is proved the same
 * way a new one is, with the account's code in its bio, and the account keeps its campaign approvals
 * and clips, so clips posted under the new name match it again.
 */
export async function renameAccount(accountId: string, userId: string, input: string): Promise<RenameOutcome> {
  const account = await owned(accountId, userId);
  if (account.status !== "VERIFIED") throw new UserError("Only connected accounts can change username. Finish connecting this one first.");
  const { handle, profileUrl } = parseHandle(account.platform as ConnectableKey, input);
  if (handle === account.handle) throw new UserError(`@${handle} is already this account's username.`);

  const taken = await db.socialAccount.findUnique({ where: { guildId_platform_handle: { guildId: account.guildId, platform: account.platform, handle } } });
  if (taken?.status === "VERIFIED") {
    throw new UserError(
      taken.userId === userId
        ? `@${handle} is already connected as its own account on your profile. Disconnect it first, then try again.`
        : `Another member has already connected @${handle}. If it's yours, open a support ticket in Discord.`,
    );
  }
  if (account.lastCheckedAt) {
    const wait = Math.ceil(VERIFY_COOLDOWN_SECONDS - (Date.now() - account.lastCheckedAt.getTime()) / 1000);
    if (wait > 0) throw new UserError(`Wait ${wait}s before checking again.`);
  }
  await takePaidLookup(userId, account.platform);

  await db.socialAccount.update({ where: { id: account.id }, data: { lastCheckedAt: new Date() } });
  const profile = await lookupProfile(account.platform as ConnectableKey, handle);
  if (profile.error) throw new SystemError(`Changing ${account.platform} @${account.handle} to @${handle}: the bio check failed (${profile.error})`);
  if (!profile.found) throw new UserError(`We couldn't find @${handle}. Check the spelling and make sure the account is public.`);
  const code = account.verificationCode.toUpperCase().replace(/\s+/g, "");
  if (!profile.bio.toUpperCase().replace(/\s+/g, "").includes(code)) {
    return { renamed: false, reason: `The code isn't in @${handle}'s bio yet. Bios can take a minute to update after you save.` };
  }

  // A pending or disconnected claim on the new username, by anyone, gives way: the bio code proves this member holds it.
  await db.$transaction(async (tx) => {
    if (taken) {
      await tx.campaignApplicationAccount.deleteMany({ where: { accountId: taken.id } });
      await tx.socialAccount.delete({ where: { id: taken.id } });
    }
    await tx.socialAccount.update({
      where: { id: account.id },
      data: { handle, profileUrl, followers: profile.followers, displayName: profile.displayName ?? account.displayName },
    });
  });
  return { renamed: true, platform: account.platform as ConnectableKey, from: account.handle, to: handle, followers: profile.followers };
}

export async function setAccountDetails(accountId: string, userId: string, niche: string | null, audience: string | null) {
  await owned(accountId, userId);
  await db.socialAccount.update({ where: { id: accountId }, data: { niche, audience } });
}

export async function disconnectAccount(accountId: string, userId: string) {
  await owned(accountId, userId);
  await db.socialAccount.update({ where: { id: accountId }, data: { status: "DISCONNECTED", codeExpiresAt: null } });
}
