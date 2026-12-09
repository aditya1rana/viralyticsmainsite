import "server-only";
import { cacheLife } from "next/cache";
import { createHash, createHmac } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { missingTable, parseUserAgent } from "./logins";
import { networkOf } from "./network";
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

const DAY = 86_400_000;
const utcDay = (offset = 0) => new Date(Date.now() - offset * DAY).toISOString().slice(0, 10);

/**
 * A visitor id for one UTC day: a hash of the connection and browser with a salt that changes every
 * day. Counts the same person once per day without a cookie, and can't be traced back or across days.
 */
function visitorIdOn(day: string, ip: string, ua: string) {
  const salt = createHmac("sha256", sessionSecret()).update(`visitors:${day}`).digest();
  return createHash("sha256").update(salt).update(`${ip}|${ua}`).digest("base64url").slice(0, 22);
}

const clientIp = (headers: Headers) => (headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || headers.get("x-real-ip") || "unknown";

/** Today's visitor id for a request, so other records (like an inquiry) can be matched to the visit. */
export const visitorIdFor = (headers: Headers) => visitorIdOn(utcDay(), clientIp(headers), headers.get("user-agent") ?? "");

/** The cookie holding a random code for the browser, so a visitor who comes back on a later day is recognised. */
export const RETURNING_COOKIE = "vx_b";
/** The browser code from a vx_b cookie value, or null when it's missing or not one of ours. */
export const browserCode = (value: string | undefined) => (value && /^[A-Za-z0-9_-]{22}$/.test(value) ? value : null);

/** Where the request comes from, as the host reports it. Vercel sends the city URL-encoded. */
function place(headers: Headers) {
  const country = headers.get("x-vercel-ip-country");
  const region = headers.get("x-vercel-ip-country-region");
  let city: string | null = null;
  try {
    city = decodeURIComponent(headers.get("x-vercel-ip-city") ?? "").trim().slice(0, 80) || null;
  } catch {
    city = null;
  }
  return {
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
    region: region && /^[A-Z0-9]{1,3}$/.test(region) ? region : null,
    city,
  };
}

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const matching = (v: unknown, re: RegExp) => (typeof v === "string" && re.test(v) ? v : null);
const ID = /^[A-Za-z0-9-]{16,40}$/;
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : null);

/** The referring page without its query or fragment, which can carry personal or one-time values. */
function pageOf(url: string) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? `${u.hostname.replace(/^www\./, "")}${u.pathname}`.replace(/\/$/, "").slice(0, 300) : null;
  } catch {
    return null;
  }
}

/**
 * Records one message from the browser tracker: a page view, the time and scroll on a page being
 * left, or a click on a link out of the site. Ignores bots and anything malformed.
 */
export async function recordBeacon(body: Record<string, unknown>, headers: Headers, userId: string | null, browserId: string | null) {
  const ua = headers.get("user-agent") ?? "";
  if (isAutomated(ua)) return;
  try {
    if (body.t === "leave") return await recordLeave(body, headers);
    const path = typeof body.path === "string" ? body.path.split(/[?#]/)[0] : "";
    if (!path.startsWith("/") || path.length > 300 || path.startsWith("/admin") || path.startsWith("/api/")) return;
    const host = (headers.get("host") ?? "unknown").split(":")[0].toLowerCase();
    const visitorId = visitorIdOn(utcDay(), clientIp(headers), ua);
    const visitId = matching(body.visit, ID);

    if (body.t === "click") {
      const target = str(body.target, 200);
      if (target) await db.pageView.create({ data: { kind: "click", visitorId, visitId, browserId, host, path, target, country: place(headers).country, userId } });
      return;
    }

    const entry = body.entry === true;
    let referrer: string | null = null;
    let referrerUrl: string | null = null;
    let source: string | null = null;
    let network: string | null = null;
    if (entry) {
      network = await networkOf(clientIp(headers));
      const ref = typeof body.ref === "string" ? body.ref.slice(0, 500) : "";
      const refHost = ref ? hostOf(ref) : null;
      referrer = refHost && !OWN_HOSTS.has(refHost) && !OWN_HOSTS.has(`www.${refHost}`) ? refHost : null;
      referrerUrl = referrer ? pageOf(ref) : null;
      const utm = str(body.utm, 60);
      source = utm ? sourceFor(utm) : referrer ? sourceFor(referrer) : "Direct";
    }
    await db.pageView.create({
      data: {
        ...(matching(body.id, ID) ? { id: body.id as string } : {}),
        kind: "view",
        visitorId,
        visitId,
        browserId,
        host,
        path,
        entry,
        referrer,
        referrerUrl,
        source,
        utmMedium: entry ? str(body.medium, 100) : null,
        utmCampaign: entry ? str(body.campaign, 100) : null,
        ...place(headers),
        network,
        ...parseUserAgent(ua),
        screen: matching(body.screen, /^\d{2,5}x\d{2,5}$/),
        language: matching(body.lang, /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8}){0,3}$/),
        timezone: typeof body.tz === "string" && body.tz.length <= 60 ? matching(body.tz, /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/) : null,
        // The tracker sends a page once, as it's left, with its time on screen and scroll.
        seconds: int(body.seconds, 6 * 3600),
        scroll: int(body.scroll, 100),
        userId,
      },
    });
  } catch (e) {
    // A repeated view id is the same view sent twice.
    if (!missingTable(e) && (e as { code?: string })?.code !== "P2002") console.error("Could not record the visit", e);
  }
}

/**
 * Time in view and scroll for a page being left. Only the visitor who opened the page can update it:
 * the view must carry their visitor id from today or yesterday (for a page left after midnight UTC).
 */
async function recordLeave(body: Record<string, unknown>, headers: Headers) {
  const id = matching(body.id, ID);
  const seconds = int(body.seconds, 6 * 3600);
  if (!id || seconds === null) return;
  const ip = clientIp(headers);
  const ua = headers.get("user-agent") ?? "";
  await db.pageView.updateMany({
    where: { id, kind: "view", visitorId: { in: [visitorIdOn(utcDay(), ip, ua), visitorIdOn(utcDay(1), ip, ua)] }, createdAt: { gte: new Date(Date.now() - DAY) } },
    data: { seconds, scroll: int(body.scroll, 100) },
  });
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
export const VISIT_PAGE = 50;

const tally = (rows: [string | null, number][], unknown = "Unknown") => rows.map(([label, n]) => ({ label: label ?? unknown, n })).sort((a, b) => b.n - a.n);
/** UTC midnight of the day `d` falls on: visitor ids, and so visits without a visit id, end there. */
const dayStart = (d: Date) => new Date(d.toISOString().slice(0, 10));

/** Totals and splits for the last 30 days. Null before the table exists. */
/** The stats above the visit list. Cached for a minute, so switching the list's tabs or pages doesn't re-run them. */
export async function visitOverview() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 600 });
  const now = Date.now();
  const since = (ms: number) => new Date(now - ms);
  const today = dayStart(new Date());
  const from = since(30 * DAY);
  const views = { kind: "view", createdAt: { gte: from } };
  const entries = { ...views, entry: true };
  try {
    const [[t], [visit], exits, pages, sources, countries, cities, devices, browsers, screens, languages, hosts, networks, campaigns, referrers, clicks, bots] = await Promise.all([
      db.$queryRaw<
        { live: number; today: number; week: number; month: number; views: number; visits: number; people: number; returningMembers: number; returningBrowsers: number }[]
      >`
        SELECT
          COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${since(5 * MIN)})::int AS live,
          COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${today})::int AS today,
          (SELECT COUNT(*) FROM (SELECT DISTINCT date_trunc('day', "createdAt"), "visitorId" FROM "PageView" WHERE kind = 'view' AND "createdAt" >= ${since(7 * DAY)}) d)::int AS week,
          (SELECT COUNT(*) FROM (SELECT DISTINCT date_trunc('day', "createdAt"), "visitorId" FROM "PageView" WHERE kind = 'view' AND "createdAt" >= ${from}) d)::int AS month,
          COUNT(*)::int AS views,
          COUNT(*) FILTER (WHERE entry)::int AS visits,
          COUNT(DISTINCT "userId")::int AS people,
          (SELECT COUNT(*) FROM (SELECT 1 FROM "PageView" WHERE kind = 'view' AND "userId" IS NOT NULL AND "createdAt" >= ${from}
             GROUP BY "userId" HAVING COUNT(DISTINCT date_trunc('day', "createdAt")) > 1) r)::int AS "returningMembers",
          (SELECT COUNT(*) FROM (SELECT 1 FROM "PageView" WHERE kind = 'view' AND "browserId" IS NOT NULL AND "createdAt" >= ${from}
             GROUP BY "browserId" HAVING COUNT(DISTINCT date_trunc('day', "createdAt")) > 1) r)::int AS "returningBrowsers"
        FROM "PageView" WHERE kind = 'view' AND "createdAt" >= ${from}`,
      // Visits the tracker groups by page load: how many left after one page, and how long a visit lasts.
      db.$queryRaw<{ tracked: number; bounced: number; medianSeconds: number }[]>`
        WITH v AS (
          SELECT COUNT(*) AS n, SUM(COALESCE(seconds, 0)) AS s FROM "PageView"
          WHERE kind = 'view' AND "visitId" IS NOT NULL AND "createdAt" >= ${from} GROUP BY "visitId")
        SELECT COUNT(*)::int AS tracked, COUNT(*) FILTER (WHERE n = 1)::int AS bounced,
          COALESCE(percentile_cont(0.5) WITHIN GROUP (ORDER BY s), 0)::float AS "medianSeconds"
        FROM v`,
      db.$queryRaw<{ label: string; n: number }[]>`
        SELECT path AS label, COUNT(*)::int AS n FROM (
          SELECT DISTINCT ON ("visitId") path FROM "PageView"
          WHERE kind = 'view' AND "visitId" IS NOT NULL AND "createdAt" >= ${from} ORDER BY "visitId", "createdAt" DESC) e
        GROUP BY path ORDER BY n DESC LIMIT 8`,
      db.pageView.groupBy({ by: ["path"], where: views, _count: { _all: true }, _avg: { seconds: true, scroll: true }, orderBy: { _count: { path: "desc" } }, take: 10 }),
      db.pageView.groupBy({ by: ["source"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["country"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["city", "region", "country"], where: { ...entries, city: { not: null } }, _count: { _all: true }, orderBy: { _count: { city: "desc" } }, take: 8 }),
      db.pageView.groupBy({ by: ["device"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["browser"], where: entries, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["screen"], where: { ...entries, screen: { not: null } }, _count: { _all: true }, orderBy: { _count: { screen: "desc" } }, take: 8 }),
      db.pageView.groupBy({ by: ["language"], where: { ...entries, language: { not: null } }, _count: { _all: true }, orderBy: { _count: { language: "desc" } }, take: 8 }),
      db.pageView.groupBy({ by: ["host"], where: views, _count: { _all: true } }),
      db.pageView.groupBy({ by: ["network"], where: { ...entries, network: { not: null } }, _count: { _all: true }, orderBy: { _count: { network: "desc" } }, take: 10 }),
      db.pageView.groupBy({
        by: ["source", "utmMedium", "utmCampaign"],
        where: { ...entries, utmCampaign: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { utmCampaign: "desc" } },
        take: 8,
      }),
      db.pageView.groupBy({ by: ["referrerUrl"], where: { ...entries, referrerUrl: { not: null } }, _count: { _all: true }, orderBy: { _count: { referrerUrl: "desc" } }, take: 8 }),
      db.pageView.groupBy({ by: ["target"], where: { kind: "click", createdAt: { gte: from } }, _count: { _all: true }, orderBy: { _count: { target: "desc" } }, take: 10 }),
      db.pageView.groupBy({ by: ["visitorId"], where: { kind: "bot", createdAt: { gte: from } }, _count: { _all: true }, _max: { createdAt: true } }),
    ]);
    return {
      ...t,
      ...visit,
      exits,
      pages: pages.map((r) => ({ label: r.path, n: r._count._all, seconds: r._avg.seconds, scroll: r._avg.scroll })),
      sources: tally(sources.map((r) => [r.source, r._count._all]), "Direct"),
      countries: tally(countries.map((r) => [r.country, r._count._all])),
      cities: cities.map((r) => ({ city: r.city!, region: r.region, country: r.country, n: r._count._all })),
      devices: tally(devices.map((r) => [r.device, r._count._all])),
      browsers: tally(browsers.map((r) => [r.browser, r._count._all])),
      screens: screens.map((r) => ({ label: r.screen!, n: r._count._all })),
      languages: languages.map((r) => ({ label: r.language!, n: r._count._all })),
      hosts: tally(hosts.map((r) => [r.host, r._count._all])),
      networks: networks.map((r) => ({ label: r.network!, n: r._count._all })),
      campaigns: campaigns.map((r) => ({ campaign: r.utmCampaign!, source: r.source, medium: r.utmMedium, n: r._count._all })),
      referrers: referrers.map((r) => ({ label: r.referrerUrl!, n: r._count._all })),
      clicks: clicks.map((r) => ({ label: r.target ?? "Unknown", n: r._count._all })),
      bots: bots.map((r) => ({ name: r.visitorId, n: r._count._all, last: r._max.createdAt! })).sort((a, b) => b.n - a.n),
    };
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}

export const VISIT_FILTERS = { all: "All visits", people: "Signed in", ai: "AI assistants", search: "Search", campaign: "Campaign links" } as const;
type VisitFilter = keyof typeof VISIT_FILTERS;
const AI = ["ChatGPT", "Perplexity", "Gemini", "Claude", "Copilot", "DeepSeek", "Grok"];
const SEARCH = ["Google", "Bing", "DuckDuckGo", "Yahoo"];

type TrailView = { id: string; visitId: string | null; visitorId: string; path: string; entry: boolean; createdAt: Date; seconds: number | null; scroll: number | null };

/**
 * The views that make up the visit starting at `entry`: those sharing its visit id, or for older views
 * without one, the same visitor's views that day from the entry until their next entry.
 */
function visitViews(entry: TrailView, trail: TrailView[]) {
  if (entry.visitId) return trail.filter((v) => v.visitId === entry.visitId);
  const own: TrailView[] = [];
  for (const v of trail) {
    if (v.visitorId !== entry.visitorId || v.createdAt < entry.createdAt) continue;
    if (v.entry && v.id !== entry.id) break;
    own.push(v);
  }
  return own;
}

/** Seconds in view across a visit's pages, or null when none of them reported a time. */
const totalSeconds = (views: { seconds: number | null }[]) => (views.some((v) => v.seconds !== null) ? views.reduce((s, v) => s + (v.seconds ?? 0), 0) : null);

/** Visits (entry pages) newest first, with the pages, time and clicks of each. */
export async function recentVisits(opts: { page?: number; filter?: string }) {
  const page = Math.max(1, opts.page ?? 1);
  const filter: VisitFilter = opts.filter && opts.filter in VISIT_FILTERS ? (opts.filter as VisitFilter) : "all";
  const where: Prisma.PageViewWhereInput = {
    kind: "view",
    entry: true,
    ...{ all: {}, people: { userId: { not: null } }, ai: { source: { in: AI } }, search: { source: { in: SEARCH } }, campaign: { utmCampaign: { not: null } } }[filter],
  };
  const [rows, total] = await Promise.all([
    db.pageView.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * VISIT_PAGE, take: VISIT_PAGE }),
    db.pageView.count({ where }),
  ]);
  const visitIds = rows.flatMap((r) => (r.visitId ? [r.visitId] : []));
  const userIds = [...new Set(rows.flatMap((r) => (r.userId ? [r.userId] : [])))];
  const browserIds = [...new Set(rows.flatMap((r) => (r.browserId ? [r.browserId] : [])))];
  const [trail, clicks, users, firstByUser, firstByBrowser] = await Promise.all([
    rows.length
      ? db.pageView.findMany({
          where: {
            kind: "view",
            OR: [{ visitId: { in: visitIds } }, { visitId: null, visitorId: { in: rows.map((r) => r.visitorId) }, createdAt: { gte: new Date(Math.min(...rows.map((r) => +r.createdAt))) } }],
          },
          select: { id: true, visitId: true, visitorId: true, path: true, entry: true, createdAt: true, seconds: true, scroll: true },
          orderBy: { createdAt: "asc" },
        })
      : [],
    visitIds.length ? db.pageView.findMany({ where: { kind: "click", visitId: { in: visitIds } }, select: { visitId: true, target: true }, orderBy: { createdAt: "asc" } }) : [],
    db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, username: true, globalName: true, avatarUrl: true } }),
    userIds.length ? db.pageView.groupBy({ by: ["userId"], where: { kind: "view", userId: { in: userIds } }, _min: { createdAt: true } }) : [],
    browserIds.length ? db.pageView.groupBy({ by: ["browserId"], where: { kind: "view", browserId: { in: browserIds } }, _min: { createdAt: true } }) : [],
  ]);
  const byUser = new Map(users.map((u) => [u.id, u]));
  const firstUser = new Map(firstByUser.map((r) => [r.userId!, r._min.createdAt!]));
  const firstBrowser = new Map(firstByBrowser.map((r) => [r.browserId!, r._min.createdAt!]));
  return {
    filter,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / VISIT_PAGE)),
    rows: rows.map((r) => {
      const own = visitViews(r, trail);
      const seen = own.length ? own : [r];
      const day = dayStart(r.createdAt);
      // Seen on an earlier day: signed in to the same account, or the same browser while that's tracked.
      const returning = Boolean((r.userId && (firstUser.get(r.userId) ?? day) < day) || (r.browserId && (firstBrowser.get(r.browserId) ?? day) < day));
      return {
        ...r,
        user: r.userId ? (byUser.get(r.userId) ?? null) : null,
        pages: seen.map((v) => v.path),
        lastAt: seen[seen.length - 1].createdAt,
        visitSeconds: totalSeconds(seen),
        entryScroll: seen[0].scroll,
        clicks: [...new Set(clicks.filter((c) => c.visitId === r.visitId).map((c) => c.target ?? ""))].filter(Boolean),
        returning,
      };
    }),
  };
}

export type Journey = {
  source: string | null;
  referrer: string | null;
  referrerUrl: string | null;
  utmCampaign: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  network: string | null;
  device: string | null;
  browser: string | null;
  language: string | null;
  pages: string[];
  visits: number;
  seconds: number | null;
  startedAt: Date;
};

/**
 * How each sender found the site before an inquiry: the pages their browser opened up to the moment
 * it was sent, over the 30 days before, starting from the first visit. Without a browser code it falls
 * back to that day's pages for their daily visitor code. Keyed by the item's id; items with no
 * matching visit are left out.
 */
export async function visitJourneys(items: { id: string; visitorId: string | null; browserId: string | null; at: Date }[]) {
  const out = new Map<string, Journey>();
  const browsers = [...new Set(items.flatMap((i) => (i.browserId ? [i.browserId] : [])))];
  const daily = [...new Set(items.flatMap((i) => (!i.browserId && i.visitorId ? [i.visitorId] : [])))];
  if (!browsers.length && !daily.length) return out;
  let views;
  try {
    views = await db.pageView.findMany({
      where: {
        kind: "view",
        OR: [{ browserId: { in: browsers } }, { visitorId: { in: daily } }],
        createdAt: { gte: new Date(Math.min(...items.map((i) => +i.at)) - 30 * DAY) },
      },
      orderBy: { createdAt: "asc" },
    });
  } catch (e) {
    if (missingTable(e)) return out;
    throw e;
  }
  for (const item of items) {
    const before = (v: (typeof views)[number]) => +v.createdAt <= +item.at + MIN && +v.createdAt >= +item.at - 30 * DAY;
    const own = item.browserId
      ? views.filter((v) => v.browserId === item.browserId && before(v))
      : views.filter((v) => v.visitorId === item.visitorId && +dayStart(v.createdAt) === +dayStart(item.at) && before(v));
    if (!own.length) continue;
    const first = own.find((v) => v.entry) ?? own[0];
    out.set(item.id, {
      source: first.source,
      referrer: first.referrer,
      referrerUrl: first.referrerUrl,
      utmCampaign: first.utmCampaign,
      city: first.city,
      region: first.region,
      country: first.country,
      network: first.network,
      device: first.device,
      browser: first.browser,
      language: first.language,
      pages: own.map((v) => v.path),
      visits: Math.max(1, own.filter((v) => v.entry).length),
      seconds: totalSeconds(own),
      startedAt: own[0].createdAt,
    });
  }
  return out;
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
