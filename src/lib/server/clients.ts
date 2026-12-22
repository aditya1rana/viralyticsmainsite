import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { sessionSecret } from "./sessionToken";
import { clipsPerDay } from "./analytics";
import { campaignImages } from "./campaignImages";
import { shownStatus } from "./campaigns";
import { tooManyTries, triedAndFailed } from "./tries";
import type { PlatformKey } from "@/lib/platforms";

// Brand clients: read-only access to the campaigns assigned to them. The rows are the bot's
// ClientUser/ClientCampaign tables, so a client made here also works in the bot's client portal and
// the other way round. Passwords use the bot's format (sha256 hex) for that reason.

const hash = (password: string) => createHash("sha256").update(password).digest("hex");

function passwordMatches(password: string, stored: string) {
  const a = Buffer.from(hash(password));
  const b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A random password shown once, e.g. "k7q2-m9xd-p4wa". Long enough that guessing it is hopeless. */
function tempPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  const chars = Array.from(bytes, (b) => abc[b % abc.length]).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

async function uniqueUsername(displayName: string) {
  const base = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "client";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}${i + 1}`;
    const [c, a] = await Promise.all([db.clientUser.findUnique({ where: { username: candidate } }), db.adminUser.findUnique({ where: { username: candidate } })]);
    if (!c && !a) return candidate;
  }
  return `${base}-${randomBytes(2).toString("hex")}`;
}

async function validCampaignIds(ids: string[]) {
  if (!ids.length) return [];
  return (await db.campaign.findMany({ where: { id: { in: ids }, guildId: guildId() }, select: { id: true } })).map((c) => c.id);
}

// ── Admin side ──────────────────────────────────────────────────────────────────────────────────────

export async function listClients() {
  const clients = await db.clientUser.findMany({ orderBy: { createdAt: "desc" }, include: { campaigns: { select: { campaignId: true } } } });
  const ids = [...new Set(clients.flatMap((c) => c.campaigns.map((x) => x.campaignId)))];
  const names = ids.length ? await db.campaign.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [];
  return clients.map((c) => ({
    ...c,
    campaignNames: c.campaigns.map((x) => names.find((n) => n.id === x.campaignId)?.name ?? "Deleted campaign"),
  }));
}

export async function getClient(id: string) {
  return db.clientUser.findUnique({ where: { id }, include: { campaigns: { select: { campaignId: true } } } });
}

/** Clients who can see one campaign, for the admin campaign page. */
export async function clientsForCampaign(campaignId: string) {
  return db.clientUser.findMany({ where: { campaigns: { some: { campaignId } } }, select: { id: true, username: true, displayName: true, isActive: true } });
}

export async function createClient(form: FormData, adminId: string) {
  const displayName = String(form.get("displayName") ?? "").trim().slice(0, 60);
  if (!displayName) throw new UserError("Give the client a name.");
  const email = String(form.get("email") ?? "").trim().slice(0, 120) || null;
  const campaignIds = await validCampaignIds(form.getAll("campaignIds").map(String));
  const username = await uniqueUsername(displayName);
  const password = tempPassword();
  const created = await db.clientUser.create({
    data: {
      username,
      passwordHash: hash(password),
      displayName,
      email,
      guildId: guildId(),
      createdBy: adminId,
      campaigns: { create: campaignIds.map((campaignId) => ({ campaignId })) },
    },
  });
  return { id: created.id, username, password };
}

export async function updateClient(id: string, form: FormData) {
  const existing = await db.clientUser.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new UserError("That client no longer exists.");
  const displayName = String(form.get("displayName") ?? "").trim().slice(0, 60);
  if (!displayName) throw new UserError("Give the client a name.");
  const campaignIds = await validCampaignIds(form.getAll("campaignIds").map(String));
  await db.$transaction([
    db.clientUser.update({
      where: { id },
      data: { displayName, email: String(form.get("email") ?? "").trim().slice(0, 120) || null, isActive: form.get("isActive") === "on" },
    }),
    db.clientCampaign.deleteMany({ where: { clientId: id } }),
    ...campaignIds.map((campaignId) => db.clientCampaign.create({ data: { clientId: id, campaignId } })),
  ]);
}

/** A new one-time password. Signs the client out everywhere, because sessions carry the old hash. */
export async function resetClientPassword(id: string) {
  const c = await db.clientUser.findUnique({ where: { id }, select: { username: true } });
  if (!c) throw new UserError("That client no longer exists.");
  const password = tempPassword();
  await db.clientUser.update({ where: { id }, data: { passwordHash: hash(password) } });
  return { username: c.username, password };
}

export async function deleteClient(id: string) {
  await db.clientUser.deleteMany({ where: { id } });
}

// ── Client sign-in ──────────────────────────────────────────────────────────────────────────────────

export const CLIENT_COOKIE = "vx_client";
const MAX_AGE = 60 * 60 * 24 * 7;
/** Binds a session to the current password: resetting it ends every session. */
const fingerprint = (passwordHash: string) => hash(`session:${passwordHash}`).slice(0, 24);

export async function signInClient(username: string, password: string, from: string) {
  const name = username.trim().toLowerCase().slice(0, 80);
  if (tooManyTries(from, name)) throw new UserError("Too many tries. Wait 15 minutes, or ask your Viralytics contact for a new password.");
  const c = await db.clientUser.findUnique({ where: { username: name } });
  // Same message whether the name or the password is wrong.
  if (!c || password.length > 200 || !passwordMatches(password, c.passwordHash)) {
    triedAndFailed(from, name);
    throw new UserError("That username and password don't match.");
  }
  if (!c.isActive) throw new UserError("This account is switched off. Ask your Viralytics contact to turn it back on.");
  await setClientCookie(c.id, c.passwordHash);
  await db.clientUser.update({ where: { id: c.id }, data: { lastLoginAt: new Date() } });
}

async function setClientCookie(id: string, passwordHash: string) {
  const token = await new SignJWT({ ph: fingerprint(passwordHash), k: "client" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(sessionSecret());
  (await cookies()).set(CLIENT_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE });
}

/**
 * Keeps an active client signed in: once their cookie is a day old, reissues it for another week,
 * but only while the account is still on and the password unchanged.
 */
export async function renewClientSession() {
  const token = (await cookies()).get(CLIENT_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    if (payload.k !== "client" || typeof payload.sub !== "string" || typeof payload.iat !== "number") return false;
    if (Date.now() / 1000 - payload.iat < 60 * 60 * 24) return false;
    const c = await db.clientUser.findUnique({ where: { id: payload.sub }, select: { id: true, isActive: true, passwordHash: true } });
    if (!c || !c.isActive || payload.ph !== fingerprint(c.passwordHash)) return false;
    await setClientCookie(c.id, c.passwordHash);
    return true;
  } catch {
    return false;
  }
}

export async function signOutClient() {
  (await cookies()).delete(CLIENT_COOKIE);
}

/** The signed-in client for this request, or null. Checks the account is still on and unchanged. */
export const getClientViewer = cache(async () => {
  const token = (await cookies()).get(CLIENT_COOKIE)?.value;
  if (!token) return null;
  await connection();
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    if (payload.k !== "client" || typeof payload.sub !== "string") return null;
    const c = await db.clientUser.findUnique({ where: { id: payload.sub }, include: { campaigns: { select: { campaignId: true } } } });
    if (!c || !c.isActive || payload.ph !== fingerprint(c.passwordHash)) return null;
    return { id: c.id, username: c.username, name: c.displayName || c.username, campaignIds: c.campaigns.map((x) => x.campaignId) };
  } catch {
    return null;
  }
});

export async function requireClient() {
  const c = await getClientViewer();
  if (!c) redirect("/client/login");
  return c;
}

// ── What a client sees ──────────────────────────────────────────────────────────────────────────────

export async function clientCampaignList(campaignIds: string[]) {
  if (!campaignIds.length) return [];
  const [campaigns, totals, images] = await Promise.all([
    db.campaign.findMany({ where: { id: { in: campaignIds } }, orderBy: { updatedAt: "desc" }, select: { id: true, name: true, brandName: true, status: true, startsAt: true, endsAt: true, viewsGoal: true } }),
    db.submission.groupBy({ by: ["campaignId"], where: { campaignId: { in: campaignIds }, status: { in: ["APPROVED", "PENDING"] } }, _count: { _all: true }, _sum: { viewsCount: true, likesCount: true } }),
    campaignImages(),
  ]);
  return campaigns.map((c) => {
    const t = totals.find((x) => x.campaignId === c.id);
    return { ...c, status: shownStatus(c), viewsGoal: c.viewsGoal ? Number(c.viewsGoal) : 0, imageUrl: images[c.id] ?? null, videos: t?._count._all ?? 0, views: t?._sum.viewsCount ?? 0, likes: t?._sum.likesCount ?? 0 };
  });
}

/** The most watched approved videos that have a picture from their platform, best first. */
export async function bestVideos(campaignIds: string[], take = 12) {
  if (!campaignIds.length) return [];
  const rows = await db.submission.findMany({
    where: { campaignId: { in: campaignIds }, status: "APPROVED", thumbnailUrl: { not: null } },
    orderBy: { viewsCount: "desc" },
    take,
    select: { id: true, platform: true, originalUrl: true, viewsCount: true, creatorHandle: true, thumbnailUrl: true },
  });
  return rows.map((v) => ({ id: v.id, href: v.originalUrl, thumb: v.thumbnailUrl!, views: v.viewsCount, platform: v.platform as PlatformKey, by: v.creatorHandle }));
}

/** One campaign's numbers and videos, as the bot's client portal shows them. Counts approved and pending clips. */
export async function clientCampaign(campaignId: string) {
  const countable = { campaignId, status: { in: ["APPROVED" as const, "PENDING" as const] } };
  const [c, byStatus, byPlatform, agg, videos, perDay, creators] = await Promise.all([
    db.campaign.findUnique({ where: { id: campaignId } }),
    db.submission.groupBy({ by: ["status"], where: { campaignId }, _count: { _all: true } }),
    db.submission.groupBy({ by: ["platform"], where: countable, _count: { _all: true }, _sum: { viewsCount: true, likesCount: true } }),
    db.submission.aggregate({ where: countable, _sum: { viewsCount: true, likesCount: true }, _count: { _all: true } }),
    db.submission.findMany({
      where: { campaignId, status: { not: "DELETED" } },
      orderBy: { viewsCount: "desc" },
      take: 500,
      select: { id: true, platform: true, originalUrl: true, viewsCount: true, likesCount: true, status: true, creatorHandle: true, createdAt: true },
    }),
    clipsPerDay({ campaignId, days: 45, counted: true }),
    db.submission.groupBy({ by: ["creatorHandle"], where: { ...countable, creatorHandle: { not: null } } }),
  ]);
  if (!c) return null;
  const st = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const views = agg._sum.viewsCount ?? 0;
  const goal = c.viewsGoal ? Number(c.viewsGoal) : 0;
  return {
    c: { ...c, status: shownStatus(c) },
    approved: st("APPROVED"),
    pending: st("PENDING"),
    rejected: st("REJECTED"),
    videos: agg._count._all,
    views,
    likes: agg._sum.likesCount ?? 0,
    goal,
    goalShare: goal > 0 ? Math.min(1, views / goal) : null,
    byPlatform: byPlatform
      .map((p) => ({ platform: p.platform as PlatformKey, videos: p._count._all, views: p._sum.viewsCount ?? 0, likes: p._sum.likesCount ?? 0 }))
      .sort((a, b) => b.views - a.views),
    perDay,
    creators: creators.length,
    list: videos,
  };
}
