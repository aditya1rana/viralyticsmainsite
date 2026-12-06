import "server-only";
import { db } from "./db";
import { guildId } from "./env";

export type DayPoint = { day: string; label: string; n: number };

const DAY = 86_400_000;

/** UTC midnight `days - 1` days ago, so a 30-day window includes today. */
function windowStart(days: number) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - (days - 1) * DAY);
}

/** Turns sparse per-day counts into one point per day, zeros included. */
function fill(rows: { d: Date; n: bigint | number }[], days: number): DayPoint[] {
  const start = windowStart(days);
  const byDay = new Map(rows.map((r) => [new Date(r.d).toISOString().slice(0, 10), Number(r.n)]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getTime() + i * DAY);
    const day = d.toISOString().slice(0, 10);
    return { day, label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), n: byDay.get(day) ?? 0 };
  });
}

/**
 * Clips submitted per day, optionally for one clipper or one campaign. `campaignsSince` keeps only
 * clips in campaigns created on or after that date (the clipper side's cutoff).
 */
export async function clipsPerDay(opts: { userId?: string; campaignId?: string; days?: number; campaignsSince?: Date } = {}) {
  const days = opts.days ?? 30;
  const rows = await db.$queryRaw<{ d: Date; n: bigint }[]>`
    SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS d, COUNT(*) AS n
    FROM "Submission"
    WHERE "guildId" = ${guildId()} AND status <> 'DELETED' AND "createdAt" >= ${windowStart(days)}
      AND (${opts.userId ?? null}::text IS NULL OR "userId" = ${opts.userId ?? null})
      AND (${opts.campaignId ?? null}::text IS NULL OR "campaignId" = ${opts.campaignId ?? null})
      AND (${opts.campaignsSince ?? null}::timestamp IS NULL OR "campaignId" IN (SELECT id FROM "Campaign" WHERE "createdAt" >= ${opts.campaignsSince ?? null}))
    GROUP BY 1 ORDER BY 1`;
  return fill(rows, days);
}

/** People who joined the Discord server per day. */
export async function membersPerDay(days = 30) {
  const rows = await db.$queryRaw<{ d: Date; n: bigint }[]>`
    SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS d, COUNT(*) AS n
    FROM "Member"
    WHERE "guildId" = ${guildId()} AND "createdAt" >= ${windowStart(days)}
    GROUP BY 1 ORDER BY 1`;
  return fill(rows, days);
}

/** People who left the Discord server per day. */
export async function leavesPerDay(days = 30) {
  const rows = await db.$queryRaw<{ d: Date; n: bigint }[]>`
    SELECT date_trunc('day', "leftAt" AT TIME ZONE 'UTC') AS d, COUNT(*) AS n
    FROM "Member"
    WHERE "guildId" = ${guildId()} AND "hasLeft" AND "leftAt" >= ${windowStart(days)}
    GROUP BY 1 ORDER BY 1`;
  return fill(rows, days);
}

export type StatusDay = { day: string; label: string; approved: number; pending: number; rejected: number };

/** Clips submitted per day, split by where they are in review (flagged counts as waiting). */
export async function clipStatusPerDay(days = 30): Promise<StatusDay[]> {
  const rows = await db.$queryRaw<{ d: Date; status: string; n: bigint }[]>`
    SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS d, status::text AS status, COUNT(*) AS n
    FROM "Submission"
    WHERE "guildId" = ${guildId()} AND status <> 'DELETED' AND "createdAt" >= ${windowStart(days)}
    GROUP BY 1, 2`;
  const byDay = new Map<string, { approved: number; pending: number; rejected: number }>();
  for (const r of rows) {
    const day = new Date(r.d).toISOString().slice(0, 10);
    const e = byDay.get(day) ?? { approved: 0, pending: 0, rejected: 0 };
    e[r.status === "APPROVED" ? "approved" : r.status === "REJECTED" ? "rejected" : "pending"] += Number(r.n);
    byDay.set(day, e);
  }
  return fill([], days).map((p) => ({ day: p.day, label: p.label, ...(byDay.get(p.day) ?? { approved: 0, pending: 0, rejected: 0 }) }));
}

/** Current views of the clips submitted each day (views keep growing after a clip is posted). */
export async function viewsPerDay(days = 30) {
  const rows = await db.$queryRaw<{ d: Date; n: bigint }[]>`
    SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS d, COALESCE(SUM("viewsCount"), 0) AS n
    FROM "Submission"
    WHERE "guildId" = ${guildId()} AND status <> 'DELETED' AND "createdAt" >= ${windowStart(days)}
    GROUP BY 1 ORDER BY 1`;
  return fill(rows, days);
}

/**
 * Joins and leaves per day, and the member count at the end of each day (the count before the window,
 * plus joins, minus leaves).
 */
export async function memberFlow(days = 90) {
  const start = windowStart(days);
  const [joins, leaves, joinedBefore, leftBefore] = await Promise.all([
    membersPerDay(days),
    leavesPerDay(days),
    db.member.count({ where: { guildId: guildId(), createdAt: { lt: start } } }),
    db.member.count({ where: { guildId: guildId(), hasLeft: true, leftAt: { lt: start } } }),
  ]);
  let n = joinedBefore - leftBefore;
  const count = joins.map((j, i) => ({ ...j, n: (n += j.n - leaves[i].n) }));
  return { count, joins, leaves };
}

/** Sum of the last `n` points, and of the `n` before them, for "vs the previous week" deltas. */
export function lastTwo(points: { n: number }[], n = 7) {
  const sum = (xs: { n: number }[]) => xs.reduce((t, p) => t + p.n, 0);
  return { now: sum(points.slice(-n)), before: sum(points.slice(-2 * n, -n)) };
}

/** Start of today in UTC, for "today's earnings". */
export const todayStart = () => windowStart(1);
/** Start of the 7-day window that ends today. */
export const weekStart = () => windowStart(7);
