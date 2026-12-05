import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Campaign, Prisma } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { campaignImages } from "./campaignImages";
import type { PlatformKey } from "@/lib/platforms";
import { daysLeft } from "@/lib/format";

export const CAMPAIGNS_TAG = "campaigns";

export type CampaignStats = {
  approvedViews: number;
  approvedClips: number;
  submissions: number;
  clippers: number;
  /** Approved views x CPM (+ per-approved bonus), capped at the budget. Same formula as the bot dashboard. */
  spent: number;
  remaining: number | null;
  /** 0..1 share of the budget used, or of the views goal when there is no budget. */
  progress: number;
};

export type CampaignCard = {
  id: string;
  name: string;
  brandName: string | null;
  description: string | null;
  status: Campaign["status"];
  platforms: PlatformKey[];
  hashtags: string[];
  budget: number | null;
  cpm: number | null;
  payPerApproved: number | null;
  currency: string;
  viewsGoal: number | null;
  requireAccounts: boolean;
  applicationMode: "AUTO" | "MANUAL";
  minAccountFollowers: number | null;
  minViewsPerVideo: number;
  maxViewsPerVideo: number;
  startsAt: Date | null;
  endsAt: Date | null;
  createdAt: Date;
  /** "12 days left", "Paused", "Ended". Worked out with the data, so cached pages never read the clock. */
  timeLeft: string;
  /** The campaign's photo, set by an admin, or null for the plain banner. */
  imageUrl: string | null;
  stats: CampaignStats;
};

export type CampaignDetail = CampaignCard & {
  guidelines: string | null;
  instructions: string | null;
  rules: string | null;
  maxSubmissionsPerUser: number | null;
  maxTotalSubmissions: number | null;
  maxAccountsPerCreator: number | null;
  allowedNiches: string[];
  allowedAudiences: string[];
  maxViewsPerCreator: number;
  limits: PayoutLimits;
};

export type PayoutLimits = {
  /** A clip needs this many views before it pays anything. 0 = no minimum. */
  minViewsForPayout: number;
  /** Most one clip can earn, or null when there's no per-clip view cap. */
  maxPerVideo: number | null;
  /** Most one clipper can earn in the campaign, or null when uncapped. */
  maxPerCreator: number | null;
};

/** The payout caps implied by a campaign's view limits and rates. */
export function payoutLimits(c: Pick<Campaign, "cpmRate" | "payPerApproved" | "minViewsPerVideo" | "maxViewsPerVideo" | "maxViewsPerCreator">): PayoutLimits {
  const cpm = num(c.cpmRate) ?? 0;
  const bonus = num(c.payPerApproved) ?? 0;
  const perVideo = c.maxViewsPerVideo ?? 0;
  const perCreator = c.maxViewsPerCreator ?? 0;
  return {
    minViewsForPayout: c.minViewsPerVideo ?? 0,
    maxPerVideo: perVideo > 0 && cpm > 0 ? (perVideo / 1000) * cpm + bonus : null,
    maxPerCreator: perCreator > 0 && cpm > 0 ? (perCreator / 1000) * cpm : null,
  };
}

const num = (v: Prisma.Decimal | bigint | number | null | undefined) => (v == null ? null : Number(v));

export function computeStats(
  c: Pick<Campaign, "contractValue" | "cpmRate" | "payPerApproved" | "viewsGoal">,
  agg: { approvedViews: number; approvedClips: number; submissions: number; clippers: number },
): CampaignStats {
  const budget = num(c.contractValue);
  const cpm = num(c.cpmRate) ?? 0;
  const bonus = num(c.payPerApproved) ?? 0;
  const raw = (agg.approvedViews / 1000) * cpm + agg.approvedClips * bonus;
  const spent = budget && budget > 0 ? Math.min(budget, raw) : raw;
  const goal = num(c.viewsGoal);
  const progress = budget && budget > 0 ? spent / budget : goal && goal > 0 ? Math.min(1, agg.approvedViews / goal) : 0;
  return { ...agg, spent, remaining: budget && budget > 0 ? Math.max(0, budget - spent) : null, progress };
}

export function toCard(c: Campaign, stats: CampaignStats, imageUrl: string | null = null): CampaignCard {
  return {
    id: c.id,
    name: c.name,
    brandName: c.brandName,
    description: c.description,
    status: c.status,
    platforms: c.platforms as PlatformKey[],
    hashtags: c.hashtags,
    budget: num(c.contractValue),
    cpm: num(c.cpmRate),
    payPerApproved: num(c.payPerApproved),
    currency: c.currency || "USD",
    viewsGoal: num(c.viewsGoal),
    requireAccounts: c.requireAccounts,
    applicationMode: c.applicationMode === "MANUAL" ? "MANUAL" : "AUTO",
    minAccountFollowers: c.minAccountFollowers,
    minViewsPerVideo: c.minViewsPerVideo ?? 0,
    maxViewsPerVideo: c.maxViewsPerVideo ?? 0,
    startsAt: c.startsAt,
    endsAt: c.endsAt,
    createdAt: c.createdAt,
    timeLeft: timeLeft(c),
    imageUrl,
    stats,
  };
}

function timeLeft(c: Pick<Campaign, "status" | "endsAt">) {
  if (c.status === "CLOSED" || c.status === "ARCHIVED") return "Ended";
  if (c.status === "PAUSED") return "Paused";
  if (c.status === "DRAFT") return "Draft";
  const d = daysLeft(c.endsAt);
  if (d == null) return "No end date";
  if (d <= 0) return "Ends today";
  return `${d} day${d === 1 ? "" : "s"} left`;
}

export function toDetail(c: Campaign, stats: CampaignStats, imageUrl: string | null = null): CampaignDetail {
  return {
    ...toCard(c, stats, imageUrl),
    guidelines: c.guidelines,
    instructions: c.instructions,
    rules: c.rules,
    maxSubmissionsPerUser: c.maxSubmissionsPerUser,
    maxTotalSubmissions: c.maxTotalSubmissions,
    maxAccountsPerCreator: c.maxAccountsPerCreator,
    allowedNiches: c.allowedNiches,
    allowedAudiences: c.allowedAudiences,
    maxViewsPerCreator: c.maxViewsPerCreator ?? 0,
    limits: payoutLimits(c),
  };
}

/** Submission totals for a set of campaigns, in two grouped queries. */
export async function statsFor(campaigns: Campaign[]) {
  const ids = campaigns.map((c) => c.id);
  const empty = { approvedViews: 0, approvedClips: 0, submissions: 0, clippers: 0 };
  if (!ids.length) return new Map<string, CampaignStats>();
  const [byStatus, clippers] = await Promise.all([
    db.submission.groupBy({
      by: ["campaignId", "status"],
      where: { campaignId: { in: ids }, status: { not: "DELETED" } },
      _sum: { viewsCount: true },
      _count: { _all: true },
    }),
    db.$queryRaw<{ campaignId: string; n: bigint }[]>`
      SELECT "campaignId", COUNT(DISTINCT "userId") AS n FROM "Submission"
      WHERE "campaignId" = ANY(${ids}) AND status <> 'DELETED' GROUP BY "campaignId"`,
  ]);
  const agg = new Map(ids.map((id) => [id, { ...empty }]));
  for (const row of byStatus) {
    const a = agg.get(row.campaignId)!;
    a.submissions += row._count._all;
    if (row.status === "APPROVED") {
      a.approvedViews += row._sum.viewsCount ?? 0;
      a.approvedClips += row._count._all;
    }
  }
  for (const row of clippers) agg.get(row.campaignId)!.clippers = Number(row.n);
  return new Map(campaigns.map((c) => [c.id, computeStats(c, agg.get(c.id)!)]));
}

/** Campaigns on the public board: live and paused first, then the most recently ended. */
export async function getBoard() {
  "use cache";
  cacheTag(CAMPAIGNS_TAG);
  cacheLife("minutes");
  const rows = await db.campaign.findMany({
    where: { guildId: guildId(), status: { in: ["ACTIVE", "PAUSED", "CLOSED", "ARCHIVED"] } },
    orderBy: [{ createdAt: "desc" }],
    take: 120,
  });
  const [stats, images] = await Promise.all([statsFor(rows), campaignImages()]);
  const cards = rows.map((c) => toCard(c, stats.get(c.id)!, images[c.id] ?? null));
  return {
    live: cards.filter((c) => c.status === "ACTIVE" || c.status === "PAUSED").sort(liveOrder),
    ended: cards.filter((c) => c.status === "CLOSED" || c.status === "ARCHIVED"),
  };
}

// Active before paused, then the most budget left.
const liveOrder = (a: CampaignCard, b: CampaignCard) =>
  (a.status === "ACTIVE" ? 0 : 1) - (b.status === "ACTIVE" ? 0 : 1) || (b.stats.remaining ?? 0) - (a.stats.remaining ?? 0);

export async function getPublicCampaign(id: string): Promise<CampaignDetail | null> {
  "use cache";
  cacheTag(CAMPAIGNS_TAG, `campaign:${id}`);
  cacheLife("minutes");
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId(), status: { not: "DRAFT" } } });
  if (!c) return null;
  const [stats, images] = await Promise.all([statsFor([c]), campaignImages()]);
  return toDetail(c, stats.get(c.id)!, images[c.id] ?? null);
}

export type LeaderRow = { userId: string; name: string; avatarUrl: string | null; views: number };

/** Clippers ranked by approved views, across the network or inside one campaign. */
export async function getLeaderboard(opts: { campaignId?: string; days?: number; take?: number } = {}) {
  "use cache";
  cacheTag(CAMPAIGNS_TAG, opts.campaignId ? `campaign:${opts.campaignId}` : "leaderboard");
  cacheLife("minutes");
  const since = opts.days ? new Date(Date.now() - opts.days * 86_400_000) : new Date(0);
  const rows = await db.$queryRaw<{ userId: string; username: string; globalName: string | null; avatarUrl: string | null; views: bigint }[]>`
    SELECT s."userId", u.username, u."globalName", u."avatarUrl",
           COALESCE(SUM(s."viewsCount"), 0) AS views
    FROM "Submission" s JOIN "User" u ON u.id = s."userId"
    WHERE s."guildId" = ${guildId()} AND s.status = 'APPROVED' AND s."createdAt" >= ${since}
      AND (${opts.campaignId ?? null}::text IS NULL OR s."campaignId" = ${opts.campaignId ?? null})
    GROUP BY s."userId", u.username, u."globalName", u."avatarUrl"
    ORDER BY views DESC
    LIMIT ${opts.take ?? 10}`;
  return rows.map<LeaderRow>((r) => ({
    userId: r.userId,
    name: r.globalName || r.username,
    avatarUrl: r.avatarUrl,
    views: Number(r.views),
  }));
}

/** Network totals shown on the clipper landing page. */
export async function getNetworkTotals() {
  "use cache";
  cacheTag(CAMPAIGNS_TAG);
  cacheLife("minutes");
  const gid = guildId();
  const [approved, live] = await Promise.all([
    db.submission.aggregate({ where: { guildId: gid, status: "APPROVED" }, _sum: { viewsCount: true }, _count: { _all: true } }),
    db.campaign.findMany({ where: { guildId: gid, status: "ACTIVE" } }),
  ]);
  const stats = await statsFor(live);
  const openBudget = live.reduce((sum, c) => sum + (stats.get(c.id)?.remaining ?? 0), 0);
  return {
    approvedViews: approved._sum.viewsCount ?? 0,
    approvedClips: approved._count._all,
    liveCampaigns: live.length,
    openBudget,
  };
}
