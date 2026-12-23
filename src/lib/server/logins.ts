import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";

/** What a sign-in record says about the browser that signed in. */
export type Client = { host: string; browser: string | null; os: string | null; device: string | null; country: string | null };

/**
 * Browser, system and device type from a user-agent string. Order matters: Edge and Opera also say
 * "Chrome", and Chrome also says "Safari". Unrecognised values stay null rather than guessed.
 */
export function parseUserAgent(ua: string): Pick<Client, "browser" | "os" | "device"> {
  const browser = /Edg(e|A|iOS)?\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser\//.test(ua)
        ? "Samsung Internet"
        : /Firefox\/|FxiOS\//.test(ua)
          ? "Firefox"
          : /Chrome\/|CriOS\//.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : null;
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /CrOS/.test(ua)
            ? "ChromeOS"
            : /Linux/.test(ua)
              ? "Linux"
              : null;
  const device = !ua ? null : /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "Tablet" : /Mobi|iPhone|iPod/.test(ua) ? "Mobile" : "Desktop";
  return { browser, os, device };
}

/** The sign-in's address, browser and country, from the request headers. */
export function clientFrom(headers: Headers): Client {
  const country = headers.get("x-vercel-ip-country");
  return {
    host: headers.get("host") ?? "unknown",
    ...parseUserAgent(headers.get("user-agent") ?? ""),
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
  };
}

/**
 * True when the sign-in table hasn't been created in this database yet: P2021 from model queries, or
 * Postgres' undefined-table error (42P01) inside P2010 from raw queries.
 */
export const missingTable = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P2021" || (e.code === "P2010" && (e.meta as { code?: unknown } | undefined)?.code === "42P01"));

/**
 * Records a sign-in and returns its id for the session cookie. `previous` is the sign-in whose cookie
 * this one replaces in the same browser. Signing in must still work if this fails (for example
 * before the table exists), so failures return null.
 */
export async function recordLogin(userId: string, client: Client, expiresAt: Date, previous: string | null): Promise<string | null> {
  try {
    const [login] = await db.$transaction([
      db.webLogin.create({ data: { userId, ...client, expiresAt }, select: { id: true } }),
      ...(previous ? [db.webLogin.updateMany({ where: { id: previous, endedAt: null }, data: { endedAt: new Date(), endReason: "replaced" } })] : []),
    ]);
    return (login as { id: string }).id;
  } catch (e) {
    if (!missingTable(e)) console.error("Could not record the sign-in", e);
    return null;
  }
}

/** Marks a sign-in as signed out. Signing out still works if this fails. */
export async function endLogin(id: string) {
  try {
    await db.webLogin.updateMany({ where: { id, endedAt: null }, data: { endedAt: new Date(), endReason: "signout" } });
  } catch (e) {
    if (!missingTable(e)) console.error("Could not record the sign-out", e);
  }
}

/** Moves a sign-in's cookie expiry after the cookie was renewed. Renewing still works if this fails. */
export async function renewLogin(id: string, expiresAt: Date) {
  try {
    await db.webLogin.updateMany({ where: { id, endedAt: null }, data: { expiresAt } });
  } catch (e) {
    if (!missingTable(e)) console.error("Could not record the renewal", e);
  }
}

/** Signs one browser out from the admin: its cookie stops working on its next request. */
export async function revokeLogin(id: string) {
  await db.webLogin.updateMany({ where: { id, endedAt: null }, data: { endedAt: new Date(), endReason: "revoked" } });
}

/**
 * True when this cookie's sign-in has ended (signed out, replaced or signed out by an admin), so a
 * copied or leftover cookie no longer works. Unknown (no record, or no table yet) counts as open.
 */
export async function loginEnded(id: string) {
  try {
    const l = await db.webLogin.findUnique({ where: { id }, select: { endedAt: true } });
    return Boolean(l?.endedAt);
  } catch (e) {
    if (missingTable(e)) return false;
    throw e;
  }
}

export type CookieState = "active" | "signedout" | "replaced" | "revoked" | "expired";

/** Whether a sign-in's cookie still works, as far as the site can tell. */
export function cookieState(l: { expiresAt: Date; endedAt: Date | null; endReason: string | null }, now = new Date()): CookieState {
  if (l.endedAt) return l.endReason === "replaced" ? "replaced" : l.endReason === "revoked" ? "revoked" : "signedout";
  return l.expiresAt > now ? "active" : "expired";
}

// ── Admin views ───────────────────────────────────────────────────────────

const DAY = 86_400_000;
export const LOGIN_PAGE = 50;

/** Search by name, username or exact Discord id; null matches everyone. */
const matchUser = (q: string | null) =>
  Prisma.sql`(${q}::text IS NULL OR u.username ILIKE '%' || ${q} || '%' OR u."globalName" ILIKE '%' || ${q} || '%' OR u.id = ${q})`;

/** Largest first; a missing value counts as "Unknown". */
const tally = (rows: [string | null, number][]) => rows.map(([label, n]) => ({ label: label ?? "Unknown", n })).sort((a, b) => b.n - a.n);

/** Totals and the browser, device and country split for the last 30 days. Null before the table exists. */
export async function loginOverview() {
  const now = new Date();
  const since = (days: number) => new Date(now.getTime() - days * DAY);
  const month = { createdAt: { gte: since(30) } };
  try {
    const [[t], devices, browsers, countries] = await Promise.all([
      db.$queryRaw<{ day: number; week: number; month: number; signIns: number; signOuts: number; active: number; activePeople: number; ever: number }[]>`
        SELECT
          COUNT(DISTINCT "userId") FILTER (WHERE "createdAt" >= ${since(1)})::int AS day,
          COUNT(DISTINCT "userId") FILTER (WHERE "createdAt" >= ${since(7)})::int AS week,
          COUNT(DISTINCT "userId") FILTER (WHERE "createdAt" >= ${since(30)})::int AS month,
          COUNT(*) FILTER (WHERE "createdAt" >= ${since(30)})::int AS "signIns",
          COUNT(*) FILTER (WHERE "endReason" = 'signout' AND "endedAt" >= ${since(30)})::int AS "signOuts",
          COUNT(*) FILTER (WHERE "endedAt" IS NULL AND "expiresAt" > ${now})::int AS active,
          COUNT(DISTINCT "userId") FILTER (WHERE "endedAt" IS NULL AND "expiresAt" > ${now})::int AS "activePeople",
          COUNT(DISTINCT "userId")::int AS ever
        FROM "WebLogin"`,
      db.webLogin.groupBy({ by: ["device"], where: month, _count: { _all: true } }),
      db.webLogin.groupBy({ by: ["browser"], where: month, _count: { _all: true } }),
      db.webLogin.groupBy({ by: ["country"], where: month, _count: { _all: true } }),
    ]);
    return {
      ...t,
      devices: tally(devices.map((r) => [r.device, r._count._all])),
      browsers: tally(browsers.map((r) => [r.browser, r._count._all])),
      countries: tally(countries.map((r) => [r.country, r._count._all])),
    };
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}

export type LoginPerson = {
  id: string;
  username: string;
  globalName: string | null;
  avatarUrl: string | null;
  logins: number;
  first: Date;
  last: Date;
  active: number;
  browser: string | null;
  os: string | null;
  device: string | null;
  country: string | null;
};

/** One row per person who has signed in, most recent first, with their latest browser. */
export async function loginPeople(opts: { q?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const where = matchUser(opts.q?.trim() || null);
  const now = new Date();
  const [rows, [count]] = await Promise.all([
    db.$queryRaw<LoginPerson[]>`
      SELECT u.id, u.username, u."globalName", u."avatarUrl",
        COUNT(*)::int AS logins, MIN(l."createdAt") AS first, MAX(l."createdAt") AS last,
        COUNT(*) FILTER (WHERE l."endedAt" IS NULL AND l."expiresAt" > ${now})::int AS active,
        (array_agg(l.browser ORDER BY l."createdAt" DESC))[1] AS browser,
        (array_agg(l.os ORDER BY l."createdAt" DESC))[1] AS os,
        (array_agg(l.device ORDER BY l."createdAt" DESC))[1] AS device,
        (array_agg(l.country ORDER BY l."createdAt" DESC))[1] AS country
      FROM "WebLogin" l JOIN "User" u ON u.id = l."userId"
      WHERE ${where}
      GROUP BY u.id
      ORDER BY last DESC
      LIMIT ${LOGIN_PAGE} OFFSET ${(page - 1) * LOGIN_PAGE}`,
    db.$queryRaw<{ n: number }[]>`
      SELECT COUNT(DISTINCT l."userId")::int AS n FROM "WebLogin" l JOIN "User" u ON u.id = l."userId" WHERE ${where}`,
  ]);
  return { rows, total: count.n, page, pages: Math.max(1, Math.ceil(count.n / LOGIN_PAGE)) };
}

export const COOKIE_FILTERS = { all: "Every sign-in", active: "Cookie active", signedout: "Signed out", replaced: "Signed in again", revoked: "Signed out by admin", expired: "Expired" } as const;
export type CookieFilter = keyof typeof COOKIE_FILTERS;

/** Every sign-in, newest first, optionally for one person or one cookie state. */
export async function loginLog(opts: { q?: string; page?: number; state?: string; user?: string }) {
  const page = Math.max(1, opts.page ?? 1);
  const state: CookieFilter = opts.state && opts.state in COOKIE_FILTERS ? (opts.state as CookieFilter) : "all";
  const q = opts.q?.trim();
  const now = new Date();
  const where: Prisma.WebLoginWhereInput = {
    ...(opts.user && { userId: opts.user }),
    ...(q && { user: { OR: [{ username: { contains: q, mode: "insensitive" } }, { globalName: { contains: q, mode: "insensitive" } }, { id: q }] } }),
    ...{
      all: {},
      active: { endedAt: null, expiresAt: { gt: now } },
      signedout: { endReason: "signout" },
      replaced: { endReason: "replaced" },
      revoked: { endReason: "revoked" },
      expired: { endedAt: null, expiresAt: { lte: now } },
    }[state],
  };
  const [rows, total] = await Promise.all([
    db.webLogin.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * LOGIN_PAGE,
      take: LOGIN_PAGE,
      include: { user: { select: { id: true, username: true, globalName: true, avatarUrl: true } } },
    }),
    db.webLogin.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / LOGIN_PAGE)), state };
}
