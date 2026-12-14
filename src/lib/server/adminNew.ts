import "server-only";
import { db } from "./db";
import { guildId } from "./env";
import { missingTable } from "./logins";

/** The admin pages whose menu items count what's new since the admin last opened them. */
export const NEW_SECTIONS = ["accounts", "logins", "clippers"] as const;
export type NewSection = (typeof NEW_SECTIONS)[number];

/**
 * What's new on the website since each time: accounts connected (still connected), people who signed
 * in, and people who signed in for the first time. The admin asking is left out of the sign-ins.
 */
export async function newCounts(since: Record<NewSection, Date>, adminId: string): Promise<Record<NewSection, number>> {
  const [accounts, people] = await Promise.all([
    db.socialAccount.count({ where: { guildId: guildId(), status: { not: "DISCONNECTED" }, createdAt: { gt: since.accounts } } }),
    db.$queryRaw<{ logins: number; clippers: number }[]>`
      WITH w AS (
        SELECT "userId", MIN("createdAt") AS first, MAX("createdAt") AS last
        FROM "WebLogin" WHERE "userId" <> ${adminId} GROUP BY "userId"
      )
      SELECT
        COUNT(*) FILTER (WHERE w.last > ${since.logins})::int AS logins,
        COUNT(*) FILTER (WHERE w.first > ${since.clippers})::int AS clippers
      FROM w`.catch((e) => {
      if (missingTable(e)) return [{ logins: 0, clippers: 0 }];
      throw e;
    }),
  ]);
  return { accounts, logins: people[0]?.logins ?? 0, clippers: people[0]?.clippers ?? 0 };
}

/** Totals for the connected accounts page: verified pages, the clippers who own them and their followers. */
export async function accountTotals() {
  const where = { guildId: guildId(), status: "VERIFIED" as const };
  const [byPlatform, owners, waiting] = await Promise.all([
    db.socialAccount.groupBy({ by: ["platform"], where, _count: { _all: true }, _sum: { followers: true } }),
    db.socialAccount.groupBy({ by: ["userId"], where }),
    db.socialAccount.count({ where: { guildId: guildId(), status: "PENDING" } }),
  ]);
  const platforms = byPlatform
    .map((p) => ({ platform: p.platform, pages: p._count._all, followers: p._sum.followers ?? 0 }))
    .sort((a, b) => b.followers - a.followers || b.pages - a.pages);
  return {
    pages: platforms.reduce((n, p) => n + p.pages, 0),
    clippers: owners.length,
    followers: platforms.reduce((n, p) => n + p.followers, 0),
    waiting,
    platforms,
  };
}
