import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { missingTable } from "./logins";
import type { PlatformKey } from "@/lib/platforms";

// A website clipper is anyone with a sign-in record: they've signed in to the site with Discord at
// least once. Their accounts, campaigns and clips are counted in this server only.

const DAY = 86_400_000;
const PAGE = 25;

/** The website's clipper numbers for the admin overview. Null until the sign-in table exists. */
export async function websiteOverview() {
  const gid = guildId();
  const now = new Date();
  const week = new Date(now.getTime() - 7 * DAY);
  try {
    const [[t], platforms, newest] = await Promise.all([
      db.$queryRaw<
        { people: number; newWeek: number; signedInWeek: number; signedInNow: number; verified: number; pending: number; withAccounts: number; inCampaign: number; withClips: number; clips: number }[]
      >`
        WITH w AS (
          SELECT "userId", MIN("createdAt") AS first, MAX("createdAt") AS last,
            BOOL_OR("endedAt" IS NULL AND "expiresAt" > ${now}) AS "signedIn"
          FROM "WebLogin" GROUP BY "userId"
        )
        SELECT
          COUNT(*)::int AS people,
          COUNT(*) FILTER (WHERE w.first >= ${week})::int AS "newWeek",
          COUNT(*) FILTER (WHERE w.last >= ${week})::int AS "signedInWeek",
          COUNT(*) FILTER (WHERE w."signedIn")::int AS "signedInNow",
          (SELECT COUNT(*) FROM "SocialAccount" a JOIN w ON w."userId" = a."userId" WHERE a."guildId" = ${gid} AND a.status = 'VERIFIED')::int AS verified,
          (SELECT COUNT(*) FROM "SocialAccount" a JOIN w ON w."userId" = a."userId" WHERE a."guildId" = ${gid} AND a.status = 'PENDING')::int AS pending,
          COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM "SocialAccount" a WHERE a."userId" = w."userId" AND a."guildId" = ${gid} AND a.status = 'VERIFIED'))::int AS "withAccounts",
          COUNT(*) FILTER (WHERE EXISTS (
            SELECT 1 FROM "CampaignApplication" ap WHERE ap."userId" = w."userId" AND ap."guildId" = ${gid}
              AND (ap.status = 'APPROVED' OR EXISTS (SELECT 1 FROM "CampaignApplicationAccount" x WHERE x."applicationId" = ap.id AND x.status = 'APPROVED'))
          ))::int AS "inCampaign",
          COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Submission" s WHERE s."userId" = w."userId" AND s."guildId" = ${gid} AND s.status <> 'DELETED'))::int AS "withClips",
          (SELECT COUNT(*) FROM "Submission" s JOIN w ON w."userId" = s."userId" WHERE s."guildId" = ${gid} AND s.status <> 'DELETED')::int AS clips
        FROM w`,
      db.$queryRaw<{ platform: PlatformKey; n: number }[]>`
        SELECT a.platform, COUNT(*)::int AS n
        FROM "SocialAccount" a
        WHERE a."guildId" = ${gid} AND a.status = 'VERIFIED' AND EXISTS (SELECT 1 FROM "WebLogin" l WHERE l."userId" = a."userId")
        GROUP BY a.platform ORDER BY n DESC`,
      db.$queryRaw<{ id: string; username: string; globalName: string | null; avatarUrl: string | null; first: Date; accounts: number }[]>`
        SELECT u.id, u.username, u."globalName", u."avatarUrl", w.first,
          (SELECT COUNT(*) FROM "SocialAccount" a WHERE a."userId" = u.id AND a."guildId" = ${gid} AND a.status = 'VERIFIED')::int AS accounts
        FROM (SELECT "userId", MIN("createdAt") AS first FROM "WebLogin" GROUP BY "userId") w
        JOIN "User" u ON u.id = w."userId"
        ORDER BY w.first DESC LIMIT 8`,
    ]);
    return { ...t, platforms, newest };
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}

export const CLIPPER_FILTERS = {
  all: "Everyone",
  accounts: "Connected an account",
  noaccounts: "No account yet",
  campaign: "In a campaign",
  clips: "Submitted clips",
} as const;
export const CLIPPER_SORTS = { newest: "Newest on the site", recent: "Last signed in", accounts: "Most accounts", views: "Most views", earned: "Most earned" } as const;
export type ClipperFilter = keyof typeof CLIPPER_FILTERS;
export type ClipperSort = keyof typeof CLIPPER_SORTS;

type Row = {
  id: string; username: string; globalName: string | null; avatarUrl: string | null;
  logins: number; first: Date; last: Date; signedIn: boolean;
  browser: string | null; os: string | null; device: string | null; country: string | null;
  joined: Date | null; hasLeft: boolean | null;
  verified: number; pending: number; followers: number;
  clips: number; approved: number; views: number; earned: number; paid: number;
};

export type WebsiteClipper = Row & {
  accounts: { id: string; platform: PlatformKey; handle: string; profileUrl: string; status: string; followers: number | null }[];
  campaigns: { id: string; name: string; status: "APPROVED" | "PENDING" | "REJECTED" }[];
};

/** Everyone who has signed in to the site, with their sign-ins, accounts, campaigns, clips and money. */
export async function websiteClippers(opts: { q?: string; page?: number; filter?: string; sort?: string }) {
  const gid = guildId();
  const page = Math.max(1, opts.page ?? 1);
  const q = opts.q?.trim() || null;
  const filter: ClipperFilter = opts.filter && opts.filter in CLIPPER_FILTERS ? (opts.filter as ClipperFilter) : "all";
  const sort: ClipperSort = opts.sort && opts.sort in CLIPPER_SORTS ? (opts.sort as ClipperSort) : "newest";
  const now = new Date();
  const order = {
    newest: Prisma.sql`w.first DESC`,
    recent: Prisma.sql`w.last DESC`,
    accounts: Prisma.sql`verified DESC, w.first DESC`,
    views: Prisma.sql`views DESC, w.first DESC`,
    earned: Prisma.sql`earned DESC, w.first DESC`,
  }[sort];
  const hasAccount = Prisma.sql`EXISTS (SELECT 1 FROM "SocialAccount" a WHERE a."userId" = u.id AND a."guildId" = ${gid} AND a.status = 'VERIFIED')`;
  const where = Prisma.sql`
    (${q}::text IS NULL OR u.username ILIKE '%' || ${q} || '%' OR u."globalName" ILIKE '%' || ${q} || '%' OR u.id = ${q})
    AND (${filter} <> 'accounts' OR ${hasAccount})
    AND (${filter} <> 'noaccounts' OR NOT ${hasAccount})
    AND (${filter} <> 'campaign' OR EXISTS (
      SELECT 1 FROM "CampaignApplication" ap WHERE ap."userId" = u.id AND ap."guildId" = ${gid}
        AND (ap.status = 'APPROVED' OR EXISTS (SELECT 1 FROM "CampaignApplicationAccount" x WHERE x."applicationId" = ap.id AND x.status = 'APPROVED'))))
    AND (${filter} <> 'clips' OR EXISTS (SELECT 1 FROM "Submission" s WHERE s."userId" = u.id AND s."guildId" = ${gid} AND s.status <> 'DELETED'))`;
  const people = Prisma.sql`
    SELECT "userId", COUNT(*)::int AS logins, MIN("createdAt") AS first, MAX("createdAt") AS last,
      BOOL_OR("endedAt" IS NULL AND "expiresAt" > ${now}) AS "signedIn",
      (array_agg(browser ORDER BY "createdAt" DESC))[1] AS browser,
      (array_agg(os ORDER BY "createdAt" DESC))[1] AS os,
      (array_agg(device ORDER BY "createdAt" DESC))[1] AS device,
      (array_agg(country ORDER BY "createdAt" DESC))[1] AS country
    FROM "WebLogin" GROUP BY "userId"`;
  try {
    const [rows, [count]] = await Promise.all([
      db.$queryRaw<Row[]>`
        WITH w AS (${people})
        SELECT u.id, u.username, u."globalName", u."avatarUrl",
          w.logins, w.first, w.last, w."signedIn", w.browser, w.os, w.device, w.country,
          m."createdAt" AS joined, m."hasLeft" AS "hasLeft",
          acc.verified, acc.pending, acc.followers,
          st.clips, st.approved, st.views, st.earned, pay.paid
        FROM w
        JOIN "User" u ON u.id = w."userId"
        LEFT JOIN "Member" m ON m."userId" = u.id AND m."guildId" = ${gid}
        LEFT JOIN LATERAL (
          SELECT COUNT(*) FILTER (WHERE a.status = 'VERIFIED')::int AS verified,
            COUNT(*) FILTER (WHERE a.status = 'PENDING')::int AS pending,
            COALESCE(SUM(a.followers) FILTER (WHERE a.status = 'VERIFIED'), 0)::int AS followers
          FROM "SocialAccount" a WHERE a."userId" = u.id AND a."guildId" = ${gid}
        ) acc ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS clips,
            COUNT(*) FILTER (WHERE s.status = 'APPROVED')::int AS approved,
            COALESCE(SUM(s."viewsCount") FILTER (WHERE s.status = 'APPROVED'), 0)::float8 AS views,
            COALESCE(SUM(CASE WHEN s.status = 'APPROVED' THEN s."viewsCount" / 1000.0 * COALESCE(c."cpmRate", 0) + COALESCE(c."payPerApproved", 0) ELSE 0 END), 0)::float8 AS earned
          FROM "Submission" s JOIN "Campaign" c ON c.id = s."campaignId"
          WHERE s."userId" = u.id AND s."guildId" = ${gid} AND s.status <> 'DELETED'
        ) st ON true
        LEFT JOIN LATERAL (
          SELECT COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'COMPLETED'), 0)::float8 AS paid
          FROM "Payout" p WHERE p."userId" = u.id AND p."guildId" = ${gid}
        ) pay ON true
        WHERE ${where}
        ORDER BY ${order}
        LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`,
      db.$queryRaw<{ n: number }[]>`
        WITH w AS (SELECT DISTINCT "userId" FROM "WebLogin")
        SELECT COUNT(*)::int AS n FROM w JOIN "User" u ON u.id = w."userId" WHERE ${where}`,
    ]);
    const ids = rows.map((r) => r.id);
    const [accounts, applications] = ids.length
      ? await Promise.all([
          db.socialAccount.findMany({
            where: { guildId: gid, userId: { in: ids }, status: { not: "DISCONNECTED" } },
            select: { id: true, userId: true, platform: true, handle: true, profileUrl: true, status: true, followers: true },
            orderBy: [{ status: "desc" }, { followers: { sort: "desc", nulls: "last" } }],
          }),
          db.campaignApplication.findMany({
            where: { guildId: gid, userId: { in: ids } },
            select: { userId: true, status: true, campaign: { select: { id: true, name: true } }, accounts: { where: { status: "APPROVED" }, select: { id: true }, take: 1 } },
            orderBy: { createdAt: "desc" },
          }),
        ])
      : [[], []];
    const clippers: WebsiteClipper[] = rows.map((r) => ({
      ...r,
      accounts: accounts
        .filter((a) => a.userId === r.id)
        .map((a) => ({ id: a.id, platform: a.platform as PlatformKey, handle: a.handle, profileUrl: a.profileUrl, status: a.status, followers: a.followers })),
      campaigns: applications
        .filter((a) => a.userId === r.id)
        .map((a) => ({ id: a.campaign.id, name: a.campaign.name, status: a.status === "APPROVED" || a.accounts.length ? ("APPROVED" as const) : a.status })),
    }));
    return { rows: clippers, total: count.n, page, pages: Math.max(1, Math.ceil(count.n / PAGE)), filter, sort };
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}
