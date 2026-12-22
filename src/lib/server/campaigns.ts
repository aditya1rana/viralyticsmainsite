import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Campaign, Prisma } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { campaignImages } from "./campaignImages";
import type { PlatformKey } from "@/lib/platforms";
import { daysLeft } from "@/lib/format";

export const CAMPAIGNS_TAG = "campaigns";

/**
 * Clippers only see campaigns created on or after this moment. Older campaigns, and every clip,
 * earning and payout that belongs to them, stay in the database and in the admin area, but the
 * clipper side treats them as if they don't exist. Move the date to change the cutoff.
 */
export const CLIPPER_CAMPAIGNS_SINCE = new Date("2026-12-06T00:00:00Z");
export const clipperCampaign = { createdAt: { gte: CLIPPER_CAMPAIGNS_SINCE } } satisfies Prisma.CampaignWhereInput;

/**
 * How long public campaign data is reused: rebuilt at most every 15 minutes. Staff edits show at once
 * (they clear the cache by tag); only view and budget numbers can lag, by up to 15 minutes.
 */
const PUBLIC_DATA = { stale: 300, revalidate: 900, expire: 86_400 };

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
  /** Clippers upload each approved clip's analytics, and staff approve them, before it pays out. */
  analyticsRequired: boolean;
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

/**
 * True once a campaign's end date has passed, even while staff still have it switched to live. Clips are refused
 * from that moment (see liveCampaign), so everyone outside the admin area sees it as ended.
 */
export const isOver = (c: Pick<Campaign, "status" | "endsAt">) => c.status === "ACTIVE" && c.endsAt != null && c.endsAt.getTime() <= Date.now();
export const shownStatus = (c: Pick<Campaign, "status" | "endsAt">): Campaign["status"] => (isOver(c) ? "CLOSED" : c.status);

export function toCard(c: Campaign, stats: CampaignStats, imageUrl: string | null = null): CampaignCard {
  return {
    id: c.id,
    name: c.name,
    brandName: c.brandName,
    description: c.description,
    status: shownStatus(c),
    platforms: c.platforms as PlatformKey[],
    hashtags: c.hashtags,
    budget: num(c.contractValue),
    cpm: num(c.cpmRate),
    payPerApproved: num(c.payPerApproved),
    currency: c.currency || "USD",
    viewsGoal: num(c.viewsGoal),
    requireAccounts: c.requireAccounts,
    analyticsRequired: c.analyticsRequired,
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

function timeLeft(c: Pick<Campaign, "status" | "endsAt" | "analyticsRequired">) {
  if (c.status === "CLOSED" || c.status === "ARCHIVED" || isOver(c)) return "Ended";
  if (c.status === "PAUSED") return c.analyticsRequired ? "Collecting analytics" : "Paused";
  if (c.status === "DRAFT") return "Draft";
  const d = daysLeft(c.endsAt);
  if (d == null) return "No end date";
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

/** Campaigns clippers can join: live only (never paused, ended or draft), most budget left first. */
export async function getLiveCampaigns(): Promise<CampaignCard[]> {
  "use cache";
  cacheTag(CAMPAIGNS_TAG);
  cacheLife(PUBLIC_DATA);
  const rows = await db.campaign.findMany({
    where: { guildId: guildId(), status: "ACTIVE", OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }], ...clipperCampaign },
    orderBy: [{ createdAt: "desc" }],
    take: 120,
  });
  const [stats, images] = await Promise.all([statsFor(rows), campaignImages()]);
  return rows.map((c) => toCard(c, stats.get(c.id)!, images[c.id] ?? null)).sort((a, b) => (b.stats.remaining ?? 0) - (a.stats.remaining ?? 0));
}

export type ContentLink = { label: string; url: string };

export const LINK_RE = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]/;

/**
 * Campaign text with its links taken out. A line holding a web address (content folders, example
 * clips) is campaign content, which only clippers in the campaign get; the rest of the text is public.
 */
function splitContent(text: string | null): { text: string | null; links: ContentLink[] } {
  if (!text) return { text, links: [] };
  const kept: string[] = [];
  const links: ContentLink[] = [];
  for (const line of text.split("\n")) {
    const url = line.match(LINK_RE)?.[0];
    if (!url) {
      kept.push(line);
      continue;
    }
    const label = line.replace(url, "").replace(/^[-•*\s]+/, "").replace(/[\s:–-]+$/, "").trim();
    links.push({ label: label || new URL(url).hostname, url });
  }
  return { text: kept.join("\n").trim() || null, links };
}

// "How to post" isn't here: it's the account setup, needed before the team approves an account, so
// its links (a logo to use as the profile picture) are for everyone.
const CONTENT_FIELDS = ["description", "rules", "guidelines"] as const;

/** A campaign row split into its public text and its content links. */
function withoutContent(c: Campaign): { campaign: Campaign; content: ContentLink[] } {
  const campaign = { ...c };
  const content: ContentLink[] = [];
  for (const f of CONTENT_FIELDS) {
    const part = splitContent(c[f]);
    campaign[f] = part.text;
    content.push(...part.links);
  }
  return { campaign, content };
}

/** A campaign as anyone may see it: every detail except its content links (see getCampaignContent). */
export async function getPublicCampaign(id: string): Promise<(CampaignDetail & { hasContent: boolean }) | null> {
  "use cache";
  cacheTag(CAMPAIGNS_TAG, `campaign:${id}`);
  cacheLife(PUBLIC_DATA);
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId(), status: { not: "DRAFT" }, ...clipperCampaign } });
  if (!c) return null;
  const [stats, images] = await Promise.all([statsFor([c]), campaignImages()]);
  const { campaign, content } = withoutContent(c);
  return { ...toDetail(campaign, stats.get(c.id)!, images[c.id] ?? null), hasContent: content.length > 0 };
}

/** A campaign's content links (folders, examples). Callers must check the viewer has joined first. */
export async function getCampaignContent(id: string): Promise<ContentLink[]> {
  "use cache";
  cacheTag(CAMPAIGNS_TAG, `campaign:${id}`);
  cacheLife(PUBLIC_DATA);
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId(), status: { not: "DRAFT" }, ...clipperCampaign } });
  return c ? withoutContent(c).content : [];
}

export type LeaderRow = { userId: string; name: string; avatarUrl: string | null; views: number };

/** Clippers ranked by approved views, across the network or inside one campaign. */
export async function getLeaderboard(opts: { campaignId?: string; days?: number; take?: number } = {}) {
  "use cache";
  cacheTag(CAMPAIGNS_TAG, opts.campaignId ? `campaign:${opts.campaignId}` : "leaderboard");
  cacheLife(PUBLIC_DATA);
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
