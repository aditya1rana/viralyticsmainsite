import "server-only";
import { createHash, createHmac } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { missingTable, parseUserAgent } from "./logins";
import { sessionSecret } from "./sessionToken";
import { isAutomated } from "@/lib/bots";
import { site } from "@/lib/site";

// ── Recording ─────────────────────────────────────────────────────────────

const OWN_HOSTS = new Set([...site.hostPairs.flatMap((p) => [...p.brand, ...p.earn]), ...Object.keys(site.movedHosts), "localhost"]);

/** Where a visit came from, by referring host or utm_source. AI assistants are listed first so Gemini isn't counted as Google. */
const SOURCES: [RegExp, string][] = [
  [/(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$|^chatgpt$/, "ChatGPT"],
  [/(^|\.)perplexity\.ai$|^perplexity$/, "Perplexity"],
  [/^gemini\.google\.com$|^gemini$/, "Gemini"],
  [/(^|\.)claude\.ai$|^claude$/, "Claude"],
  [/(^|\.)copilot\.microsoft\.com$|^copilot$/, "Copilot"],
  [/(^|\.)deepseek\.com$/, "DeepSeek"],
  [/(^|\.)grok\.com$/, "Grok"],
  [/(^|\.)google\.[a-z.]+$|^google$/, "Google"],
  [/(^|\.)bing\.com$|^bing$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)yahoo\.[a-z.]+$/, "Yahoo"],
  [/(^|\.)(discord\.com|discordapp\.com|discord\.gg)$|^discord$/, "Discord"],
  [/(^|\.)instagram\.com$|^(ig|instagram)$/, "Instagram"],
  [/(^|\.)tiktok\.com$|^tiktok$/, "TikTok"],
  [/(^|\.)(youtube\.com|youtu\.be)$|^youtube$/, "YouTube"],
  [/(^|\.)(x\.com|twitter\.com)$|^t\.co$|^(x|twitter)$/, "X"],
  [/(^|\.)reddit\.com$|^reddit$/, "Reddit"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$|^linkedin$/, "LinkedIn"],
  [/(^|\.)(whatsapp\.com|wa\.me)$|^whatsapp$/, "WhatsApp"],
  [/(^|\.)(facebook\.com|fb\.com)$|^(fb|facebook)$/, "Facebook"],
  [/(^|\.)(t\.me|telegram\.org)$|^telegram$/, "Telegram"],
];

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "") || null;
  } catch {
    return null;
  }
};

/** A named source for a referrer host or utm_source value, else the value itself. */
export function sourceFor(value: string) {
  const v = value.toLowerCase().trim();
  for (const [re, name] of SOURCES) if (re.test(v)) return name;
  return v.slice(0, 60);
}

/**
 * Today's visitor id: a hash of the connection and browser with a salt that changes every UTC day.
 * Counts the same person once per day without a cookie, and can't be traced back or across days.
 */
function visitorId(ip: string, ua: string) {
  const day = new Date().toISOString().slice(0, 10);
  const salt = createHmac("sha256", sessionSecret()).update(`visitors:${day}`).digest();
  return createHash("sha256").update(salt).update(`${ip}|${ua}`).digest("base64url").slice(0, 22);
}

export type ViewInput = { path: string; ref: string; entry: boolean; utm: string | null };

/** Records one page view from the browser tracker. Ignores bots and anything malformed. */
export async function recordView(input: ViewInput, headers: Headers, userId: string | null) {
  const ua = headers.get("user-agent") ?? "";
  if (isAutomated(ua)) return;
  const path = input.path.split(/[?#]/)[0];
  if (!path.startsWith("/") || path.length > 300 || path.startsWith("/admin") || path.startsWith("/api/")) return;
  const host = (headers.get("host") ?? "unknown").split(":")[0].toLowerCase();
  const ip = (headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || headers.get("x-real-ip") || "unknown";
  const country = headers.get("x-vercel-ip-country");

  let referrer: string | null = null;
  let source: string | null = null;
  if (input.entry) {
    const refHost = input.ref ? hostOf(input.ref) : null;
    referrer = refHost && !OWN_HOSTS.has(refHost) && !OWN_HOSTS.has(`www.${refHost}`) ? refHost : null;
    source = input.utm ? sourceFor(input.utm) : referrer ? sourceFor(referrer) : "Direct";
  }

  try {
    await db.pageView.create({
      data: {
        kind: "view",
        visitorId: visitorId(ip, ua),
        host,
        path,
        entry: input.entry,
        referrer,
        source,
        country: country && /^[A-Z]{2}$/.test(country) ? country : null,
        ...parseUserAgent(ua),
        userId,
      },
    });
  } catch (e) {
    if (!missingTable(e)) console.error("Could not record the visit", e);
  }
}

/** Records a page fetched by a known crawler. */
export async function recordBot(bot: string, host: string, path: string, country: string | null) {
  try {
    await db.pageView.create({ data: { kind: "bot", visitorId: bot.slice(0, 60), host, path: path.slice(0, 300), country } });
  } catch (e) {
    if (!missingTable(e)) console.error("Could not record the crawler visit", e);
  }
}

// ── Admin views ───────────────────────────────────────────────────────────

const MIN = 60_000;
const DAY = 86_400_000;
export const VISIT_PAGE = 50;

const tally = (rows: [string | null, number][], unknown = "Unknown") => rows.map(([label, n]) => ({ label: label ?? unknown, n })).sort((a, b) => b.n - a.n);

/** Totals and splits for the last 30 days. Null before the table exists. */
export async function visitOverview() {
  const now = Date.now();
  const since = (ms: number) => new Date(now - ms);
  const today = new Date(new Date().toISOString().slice(0, 10));
  const views = { kind: "view", createdAt: { gte: since(30 * DAY) } };
  const entries = { ...views, entry: true };
  try {
    const [[t], pages, sources, countries, devices, browsers, hosts, bots] = await Promise.all([
      db.$queryRaw<{ live: number; today: number; week: number; month: number; views: number; visits: number; people: number; converted: number }[]>`
        SELECT
          COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${since(5 * MIN)})::int AS live,
          COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${today})::int AS today,
          (SELECT COUNT(*) FROM (SELECT DISTINCT date_trunc('day', "createdAt"), "visitorId" FROM "PageView" WHERE kind = 'view' AND "createdAt" >= ${since(7 * DAY)}) d)::int AS week,
          (SELECT COUNT(*) FROM (SELECT DISTINCT date_trunc('day', "createdAt"), "visitorId" FROM "PageView" WHERE kind = 'view' AND "createdAt" >= ${since(30 * DAY)}) d)::int AS month,
          COUNT(*)::int AS views,
          COUNT(*) FILTER (WHERE entry)::int AS visits,
          COUNT(DISTINCT "userId")::int AS people,
          COUNT(DISTINCT "visitorId") FILTER (WHERE "userId" IS NOT NULL)::int AS converted
        FROM "PageView" WHERE kind = 'view' AND "createdAt" >= ${since(30 * DAY)}`,
      db.pageView.groupBy({ by: ["path"], where: views, _count: { _all: true }, orderBy: { _count: { path: "desc" } }, take: 10 }),
      db.pageView.groupBy({ by: ["source"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["country"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["device"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["browser"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["host"], where: views, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["visitorId"], where: { kind: "bot", createdAt: { gte: since(30 * DAY) } }, _count: { _all: true }, _max: { createdAt: true } }),
    ]);
    return {
      ...t,
      pages: pages.map((r) => ({ label: r.path, n: r._count._all })),
      sources: tally(sources.map((r) => [r.source, r._count._all]), "Direct"),
      countries: tally(countries.map((r) => [r.country, r._count._all])),
      devices: tally(devices.map((r) => [r.device, r._count._all])),
      browsers: tally(browsers.map((r) => [r.browser, r._count._all])),
      hosts: tally(hosts.map((r) => [r.host, r._count._all])),
      bots: bots.map((r) => ({ name: r.visitorId, n: r._count._all, last: r._max.createdAt! })).sort((a, b) => b.n - a.n),
    };
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}

export const VISIT_FILTERS = { all: "Every visit", people: "Signed in", ai: "From AI assistants", search: "From search" } as const;
type VisitFilter = keyof typeof VISIT_FILTERS;
const AI = ["ChatGPT", "Perplexity", "Gemini", "Claude", "Copilot", "DeepSeek", "Grok"];
const SEARCH = ["Google", "Bing", "DuckDuckGo", "Yahoo"];

/** Visits (entry pages) newest first, with the pages each visitor saw that day. */
export async function recentVisits(opts: { page?: number; filter?: string }) {
  const page = Math.max(1, opts.page ?? 1);
  const filter: VisitFilter = opts.filter && opts.filter in VISIT_FILTERS ? (opts.filter as VisitFilter) : "all";
  const where: Prisma.PageViewWhereInput = {
    kind: "view",
    entry: true,
    ...{ all: {}, people: { userId: { not: null } }, ai: { source: { in: AI } }, search: { source: { in: SEARCH } } }[filter],
  };
  const [rows, total] = await Promise.all([
    db.pageView.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * VISIT_PAGE, take: VISIT_PAGE }),
    db.pageView.count({ where }),
  ]);
  // Pages seen in each visit: the same visitor's views that day, from the entry on.
  const [trail, users] = await Promise.all([
    rows.length
      ? db.pageView.findMany({
          where: { kind: "view", visitorId: { in: rows.map((r) => r.visitorId) }, createdAt: { gte: new Date(Math.min(...rows.map((r) => +r.createdAt))) } },
          select: { id: true, visitorId: true, path: true, entry: true, createdAt: true },
          orderBy: { createdAt: "asc" },
        })
      : [],
    db.user.findMany({ where: { id: { in: [...new Set(rows.flatMap((r) => (r.userId ? [r.userId] : [])))] } }, select: { id: true, username: true, globalName: true, avatarUrl: true } }),
  ]);
  const byUser = new Map(users.map((u) => [u.id, u]));
  return {
    filter,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / VISIT_PAGE)),
    rows: rows.map((r) => {
      // Visitor ids change daily, so the same id is the same day; a later entry starts a new visit.
      const seen: string[] = [];
      let lastAt = r.createdAt;
      for (const v of trail) {
        if (v.visitorId !== r.visitorId || v.createdAt < r.createdAt) continue;
        if (v.entry && v.id !== r.id) break;
        seen.push(v.path);
        lastAt = v.createdAt;
      }
      return { ...r, user: r.userId ? (byUser.get(r.userId) ?? null) : null, pages: seen, lastAt };
    }),
  };
}

/** Last time each signed-in person loaded a page, for the logins list. */
export async function lastActive(userIds: string[]) {
  if (!userIds.length) return new Map<string, Date>();
  try {
    const rows = await db.pageView.groupBy({ by: ["userId"], where: { kind: "view", userId: { in: userIds } }, _max: { createdAt: true } });
    return new Map(rows.map((r) => [r.userId!, r._max.createdAt!]));
  } catch (e) {
    if (missingTable(e)) return new Map<string, Date>();
    throw e;
  }
}
