import "server-only";
import { cache } from "react";
import { nanoid } from "nanoid";
import type { Campaign, Prisma, SocialAccount } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { parseVideoUrl, videoMeta } from "./urls";
import { statsFor, toCard, type CampaignCard } from "./campaigns";
import { campaignImages } from "./campaignImages";
import { todayStart, weekStart } from "./analytics";
import { audienceLabel, nicheLabel, platformInfo, type PlatformKey } from "@/lib/platforms";

// ── Campaign eligibility (same rules as the bot's applicationService) ─────────────────────────────

type Rules = Pick<Campaign, "platforms" | "minAccountFollowers" | "allowedNiches" | "allowedAudiences">;

/** Why an account can't be used for a campaign, or null when it can. */
export function ineligibleReason(campaign: Rules, account: SocialAccount): string | null {
  if (account.status !== "VERIFIED") return "Not verified yet";
  if (campaign.platforms.length && !campaign.platforms.includes(account.platform)) {
    return `${platformInfo[account.platform as PlatformKey].short} isn't allowed in this campaign`;
  }
  const min = Number(campaign.minAccountFollowers || 0);
  if (min > 0 && Number(account.followers ?? 0) < min) return `Needs ${min.toLocaleString("en-US")}+ followers`;
  if (campaign.allowedNiches.length && (!account.niche || !campaign.allowedNiches.includes(account.niche))) {
    return `Niche must be ${campaign.allowedNiches.map(nicheLabel).join(" or ")}`;
  }
  if (campaign.allowedAudiences.length && (!account.audience || !campaign.allowedAudiences.includes(account.audience))) {
    return `Audience must be ${campaign.allowedAudiences.map(audienceLabel).join(" or ")}`;
  }
  return null;
}

async function liveCampaign(campaignId: string) {
  const c = await db.campaign.findFirst({ where: { id: campaignId, guildId: guildId() } });
  if (!c) throw new UserError("That campaign doesn't exist.");
  if (c.status !== "ACTIVE") throw new UserError(c.status === "PAUSED" ? "This campaign is paused right now." : "This campaign has ended.");
  const now = new Date();
  if (c.startsAt && c.startsAt > now) throw new UserError("This campaign hasn't started yet.");
  if (c.endsAt && c.endsAt < now) throw new UserError("This campaign has ended.");
  return c;
}

/** Gives the campaign's Discord role when the bot token is configured. Best effort. */
async function grantCampaignRole(userId: string, roleId: string | null) {
  const token = String(process.env.DISCORD_BOT_TOKEN ?? "").trim();
  if (!token || !roleId) return;
  await fetch(`https://discord.com/api/v10/guilds/${guildId()}/members/${userId}/roles/${roleId}`, {
    method: "PUT",
    headers: { Authorization: `Bot ${token}`, "X-Audit-Log-Reason": "Joined campaign on viralytics.online" },
    signal: AbortSignal.timeout(8000),
  }).catch((err) => console.warn("[campaign role]", err));
}

/** Accounts one clipper can put in a campaign: the campaign's own limit, or 10 when it sets none. */
export const accountCap = (max: number | null) => (max && max > 0 ? max : 10);

/** The viewer's accounts split into usable and not usable for a campaign, plus their application. */
export async function joinState(campaignId: string, userId: string) {
  const c = await db.campaign.findFirst({ where: { id: campaignId, guildId: guildId() } });
  if (!c) return null;
  const [accounts, application] = await Promise.all([
    db.socialAccount.findMany({
      where: { guildId: guildId(), userId, status: { not: "DISCONNECTED" } },
      orderBy: [{ followers: { sort: "desc", nulls: "last" } }],
    }),
    db.campaignApplication.findUnique({
      where: { campaignId_userId: { campaignId, userId } },
      include: { accounts: { select: { accountId: true, status: true } } },
    }),
  ]);
  const linked = new Map(application?.accounts.map((a) => [a.accountId, a.status]) ?? []);
  return {
    requireAccounts: c.requireAccounts,
    applicationMode: c.applicationMode === "MANUAL" ? ("MANUAL" as const) : ("AUTO" as const),
    maxAccounts: accountCap(c.maxAccountsPerCreator),
    applicationStatus: application?.status ?? null,
    accounts: accounts.map((a) => ({
      id: a.id,
      platform: a.platform as PlatformKey,
      handle: a.handle,
      followers: a.followers,
      reason: ineligibleReason(c, a),
      linked: linked.get(a.id) ?? null,
    })),
  };
}

export async function joinCampaign(campaignId: string, userId: string, accountIds: string[]) {
  const c = await liveCampaign(campaignId);
  if (!c.requireAccounts) {
    // No accounts needed: an approved application with no accounts records the join, so the
    // campaign shows in "My campaigns" before the first clip. The bot reads these rows the same way.
    await db.campaignApplication.upsert({
      where: { campaignId_userId: { campaignId, userId } },
      update: {},
      create: { guildId: c.guildId, campaignId, userId, status: "APPROVED" },
    });
    await grantCampaignRole(userId, c.roleId);
    return { autoApproved: true, added: 0 };
  }
  if (!accountIds.length) throw new UserError("Pick at least one account.");

  const state = (await joinState(campaignId, userId))!;
  const eligible = new Set(state.accounts.filter((a) => !a.reason).map((a) => a.id));
  const chosen = accountIds.filter((id) => eligible.has(id));
  if (!chosen.length) throw new UserError("None of those accounts can be used for this campaign.");

  const alreadyIn = state.accounts.filter((a) => a.linked && a.linked !== "REJECTED").map((a) => a.id);
  const toAdd = chosen.filter((id) => !alreadyIn.includes(id));
  const max = accountCap(c.maxAccountsPerCreator);
  if (new Set([...alreadyIn, ...toAdd]).size > max) {
    throw new UserError(`This campaign allows up to ${max} account${max === 1 ? "" : "s"} per clipper.`);
  }
  if (!toAdd.length) throw new UserError("Those accounts are already in this campaign.");

  const auto = c.applicationMode !== "MANUAL";
  const status = auto ? "APPROVED" : "PENDING";
  await db.$transaction(async (tx) => {
    const app = await tx.campaignApplication.upsert({
      where: { campaignId_userId: { campaignId, userId } },
      update: {},
      create: { guildId: c.guildId, campaignId, userId, status },
    });
    for (const accountId of toAdd) {
      await tx.campaignApplicationAccount.upsert({
        where: { applicationId_accountId: { applicationId: app.id, accountId } },
        update: { status },
        create: { applicationId: app.id, accountId, status },
      });
    }
    const statuses = await tx.campaignApplicationAccount.findMany({ where: { applicationId: app.id }, select: { status: true } });
    const overall = statuses.some((s) => s.status === "APPROVED")
      ? "APPROVED"
      : statuses.some((s) => s.status === "PENDING")
        ? "PENDING"
        : "REJECTED";
    await tx.campaignApplication.update({ where: { id: app.id }, data: { status: overall } });
  });
  if (auto) await grantCampaignRole(userId, c.roleId);
  return { autoApproved: auto, added: toAdd.length };
}

// ── Submitting a clip ──────────────────────────────────────────────────────────────────────────────

const PLACEHOLDER_OWNERS = new Set(["instagram_creator", "tiktok_creator", "yt_creator", "youtube_creator", "creator", "unknown"]);

export async function submitClip(userId: string, campaignId: string, link: string) {
  const c = await liveCampaign(campaignId);
  const parsed = parseVideoUrl(link);
  if (!parsed.ok) throw new UserError(parsed.error);
  if (c.platforms.length && !c.platforms.includes(parsed.platform)) {
    throw new UserError(`This campaign takes ${c.platforms.map((p) => platformInfo[p as PlatformKey].short).join(", ")} clips only.`);
  }

  if (!c.requireAccounts && !(await hasJoined(campaignId, userId))) {
    throw new UserError("Join this campaign before submitting clips to it.");
  }
  const gid = c.guildId;
  const [mine, total, dupe] = await Promise.all([
    db.submission.count({ where: { campaignId, userId, status: { not: "DELETED" } } }),
    c.maxTotalSubmissions ? db.submission.count({ where: { campaignId, status: { not: "DELETED" } } }) : Promise.resolve(0),
    db.submission.findUnique({ where: { normalizedUrl_campaignId: { normalizedUrl: parsed.normalizedUrl, campaignId } }, select: { userId: true } }),
  ]);
  if (dupe) throw new UserError(dupe.userId === userId ? "You've already submitted this video." : "This video was already submitted by someone else.");
  if (c.maxSubmissionsPerUser && mine >= c.maxSubmissionsPerUser) throw new UserError(`You've reached this campaign's limit of ${c.maxSubmissionsPerUser} clips.`);
  if (c.maxTotalSubmissions && total >= c.maxTotalSubmissions) throw new UserError("This campaign isn't taking new clips anymore.");

  const meta = await videoMeta(parsed.platform, parsed.url);
  let note: string | null = null;

  if (c.requireAccounts) {
    const approved = await db.campaignApplicationAccount.findMany({
      where: { status: "APPROVED", application: { campaignId, userId }, account: { status: "VERIFIED", platform: parsed.platform } },
      include: { account: true },
    });
    if (!approved.length) {
      throw new UserError(`You need an approved ${platformInfo[parsed.platform].short} account in this campaign before submitting. Join the campaign with one first.`);
    }
    const owner = meta.ownerHandle;
    if (!owner || PLACEHOLDER_OWNERS.has(owner)) {
      note = `Owner not confirmed. Allowed accounts: ${approved.map((a) => "@" + a.account.handle).join(", ")}`;
    } else if (
      !approved.some(
        (a) =>
          a.account.handle.toLowerCase() === owner ||
          (a.account.platform === "YOUTUBE_SHORTS" && a.account.displayName?.trim().toLowerCase() === meta.ownerName?.trim().toLowerCase()),
      )
    ) {
      throw new UserError(`This video is from @${owner}, which isn't one of your approved accounts in this campaign.`);
    }
  }

  const created = await db.$transaction(async (tx) => {
    const s = await tx.submission.create({
      data: {
        shortId: nanoid(10),
        guildId: gid,
        userId,
        campaignId,
        platform: parsed.platform,
        originalUrl: parsed.url,
        normalizedUrl: parsed.normalizedUrl,
        notes: note,
        thumbnailUrl: meta.thumbnailUrl,
        creatorHandle: meta.ownerHandle,
        status: "PENDING",
      },
    });
    await tx.member.updateMany({ where: { guildId: gid, userId }, data: { totalSubmissions: { increment: 1 } } });
    return s;
  });
  return { shortId: created.shortId, flagged: Boolean(note) };
}

// ── Dashboard data ─────────────────────────────────────────────────────────────────────────────────

/** Estimated earnings for approved clips, using each campaign's CPM and per-clip bonus. */
export async function earningsByCampaign(userId: string, since?: Date) {
  const rows = await db.submission.groupBy({
    by: ["campaignId"],
    where: { userId, guildId: guildId(), status: "APPROVED", ...(since ? { createdAt: { gte: since } } : {}) },
    _sum: { viewsCount: true },
    _count: { _all: true },
  });
  if (!rows.length) return [];
  const campaigns = await db.campaign.findMany({ where: { id: { in: rows.map((r) => r.campaignId) } } });
  const byId = new Map(campaigns.map((c) => [c.id, c]));
  return rows.map((r) => {
    const c = byId.get(r.campaignId)!;
    const views = r._sum.viewsCount ?? 0;
    const est = (views / 1000) * Number(c.cpmRate ?? 0) + r._count._all * Number(c.payPerApproved ?? 0);
    return { campaignId: c.id, campaign: c.name, currency: c.currency, views, clips: r._count._all, estimated: est };
  });
}

const sumEstimated = (rows: { estimated: number }[]) => rows.reduce((n, r) => n + r.estimated, 0);

// Same curve as the bot's xpEngine: level n needs n * 100 + 50 XP.
const xpForLevel = (level: number) => level * 100 + 50;
const totalXpForLevel = (level: number) => Array.from({ length: level }, (_, i) => xpForLevel(i + 1)).reduce((a, b) => a + b, 0);

/** Everything the clipper home and profile show, in one round of queries. */
async function loadDashboard(userId: string) {
  const gid = guildId();
  const [byStatus, accounts, payouts, earnings, week, today, member, apps, subCampaigns] = await Promise.all([
    db.submission.groupBy({ by: ["status"], where: { userId, guildId: gid, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.socialAccount.findMany({ where: { userId, guildId: gid, status: { not: "DISCONNECTED" } }, select: { status: true, followers: true, platform: true } }),
    db.payout.groupBy({ by: ["status"], where: { userId, guildId: gid }, _sum: { amount: true } }),
    earningsByCampaign(userId),
    earningsByCampaign(userId, weekStart()),
    earningsByCampaign(userId, todayStart()),
    db.member.findUnique({ where: { guildId_userId: { guildId: gid, userId } }, select: { createdAt: true, level: true, totalXp: true } }),
    db.campaignApplication.findMany({ where: { userId, guildId: gid }, select: { campaignId: true } }),
    db.submission.groupBy({ by: ["campaignId"], where: { userId, guildId: gid, status: { not: "DELETED" } } }),
  ]);
  const row = (s: string) => byStatus.find((r) => r.status === s);
  const count = (s: string) => row(s)?._count._all ?? 0;
  const views = (s: string) => row(s)?._sum.viewsCount ?? 0;
  const paid = payouts.filter((p) => p.status === "COMPLETED").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0);
  const owed = payouts.filter((p) => p.status === "PENDING" || p.status === "PROCESSING").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0);
  const verified = accounts.filter((a) => a.status === "VERIFIED");
  const approved = count("APPROVED");
  const rejected = count("REJECTED");
  const estimated = sumEstimated(earnings);
  const level = member?.level ?? 0;
  const xp = member?.totalXp ?? 0;
  const intoLevel = Math.max(0, xp - totalXpForLevel(level));
  return {
    memberSince: member?.createdAt ?? null,
    level,
    xp,
    levelProgress: { into: intoLevel, needed: xpForLevel(level + 1) },
    /** Approved out of reviewed clips, or null before anything is reviewed. */
    approvalRate: approved + rejected > 0 ? approved / (approved + rejected) : null,
    followers: verified.reduce((n, a) => n + (a.followers ?? 0), 0),
    verifiedAccounts: verified.length,
    pendingAccounts: accounts.length - verified.length,
    campaigns: new Set([...apps.map((a) => a.campaignId), ...subCampaigns.map((s) => s.campaignId)]).size,
    submissions: byStatus.reduce((n, r) => n + r._count._all, 0),
    approved,
    pending: count("PENDING") + count("FLAGGED"),
    rejected,
    totalViews: byStatus.reduce((n, r) => n + (r._sum.viewsCount ?? 0), 0),
    approvedViews: views("APPROVED"),
    pendingViews: views("PENDING") + views("FLAGGED"),
    rejectedViews: views("REJECTED"),
    estimated,
    week: sumEstimated(week),
    today: sumEstimated(today),
    paid,
    owed,
    /** Estimated earnings not yet covered by a completed or scheduled payout. */
    unpaid: Math.max(0, estimated - paid - owed),
    earnings,
  };
}

/** Deduplicated per request: the top bar and the page both read it. */
export const dashboard = cache(loadDashboard);
export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;

/** The viewer's position on the all-time leaderboard, or null with no approved views. */
/**
 * The viewer's place among clippers ranked by approved views, over the same window as the leaderboard
 * (approved clips sent in the last `days`, or all time). `ahead` is the total of the clipper just above,
 * or null at the top.
 */
export async function myRank(userId: string, days?: number) {
  const since = days ? new Date(Date.now() - days * 86_400_000) : new Date(0);
  const rows = await db.$queryRaw<{ rank: bigint; total: bigint; views: bigint; ahead: bigint | null }[]>`
    WITH t AS (
      SELECT "userId", SUM("viewsCount") AS v FROM "Submission"
      WHERE "guildId" = ${guildId()} AND status = 'APPROVED' AND "createdAt" >= ${since} GROUP BY "userId"
    )
    SELECT (SELECT COUNT(*) + 1 FROM t WHERE v > me.v) AS rank, (SELECT COUNT(*) FROM t) AS total,
           me.v AS views, (SELECT MIN(v) FROM t WHERE v > me.v) AS ahead
    FROM t me WHERE me."userId" = ${userId}`;
  const r = rows[0];
  return r ? { rank: Number(r.rank), of: Number(r.total), views: Number(r.views), ahead: r.ahead == null ? null : Number(r.ahead) } : null;
}

export async function myAccounts(userId: string) {
  return db.socialAccount.findMany({
    where: { guildId: guildId(), userId, status: { not: "DISCONNECTED" } },
    orderBy: [{ status: "desc" }, { createdAt: "asc" }],
  });
}

export async function mySubmissions(userId: string, opts: { status?: string; page?: number } = {}) {
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.SubmissionWhereInput = {
    userId,
    guildId: guildId(),
    // "In review" covers clips flagged for a manual owner check too.
    status:
      opts.status === "PENDING"
        ? { in: ["PENDING" as const, "FLAGGED" as const] }
        : opts.status === "APPROVED" || opts.status === "REJECTED"
          ? (opts.status as "APPROVED" | "REJECTED")
          : { not: "DELETED" as const },
  };
  const [rows, total] = await Promise.all([
    db.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 24,
      take: 24,
      include: { campaign: { select: { id: true, name: true, cpmRate: true, payPerApproved: true, currency: true, minViewsPerVideo: true } } },
    }),
    db.submission.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / 24)) };
}

export async function myPayouts(userId: string) {
  return db.payout.findMany({
    where: { userId, guildId: guildId() },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { campaign: { select: { name: true } } },
  });
}

export type MyCampaign = CampaignCard & {
  application: "PENDING" | "APPROVED" | "REJECTED" | null;
  accountsIn: number;
  accountsWaiting: number;
  clips: number;
  approvedClips: number;
  pendingClips: number;
  views: number;
  estimated: number;
};

/** Campaigns the viewer has joined or submitted to, with their own numbers in each. */
export async function myCampaigns(userId: string): Promise<MyCampaign[]> {
  const gid = guildId();
  const [apps, subs] = await Promise.all([
    db.campaignApplication.findMany({ where: { userId, guildId: gid }, select: { campaignId: true, status: true, accounts: { select: { status: true } } } }),
    db.submission.groupBy({ by: ["campaignId", "status"], where: { userId, guildId: gid, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
  ]);
  const ids = [...new Set([...apps.map((a) => a.campaignId), ...subs.map((s) => s.campaignId)])];
  if (!ids.length) return [];
  const campaigns = await db.campaign.findMany({ where: { id: { in: ids } }, orderBy: { createdAt: "desc" } });
  const [stats, images] = await Promise.all([statsFor(campaigns), campaignImages()]);
  return campaigns
    .map((c) => {
      const mine = subs.filter((s) => s.campaignId === c.id);
      const ofStatus = (st: string) => mine.find((m) => m.status === st);
      const approvedClips = ofStatus("APPROVED")?._count._all ?? 0;
      const approvedViews = ofStatus("APPROVED")?._sum.viewsCount ?? 0;
      const app = apps.find((a) => a.campaignId === c.id);
      return {
        ...toCard(c, stats.get(c.id)!, images[c.id] ?? null),
        application: app?.status ?? null,
        accountsIn: app?.accounts.filter((a) => a.status === "APPROVED").length ?? 0,
        accountsWaiting: app?.accounts.filter((a) => a.status === "PENDING").length ?? 0,
        clips: mine.reduce((n, m) => n + m._count._all, 0),
        approvedClips,
        pendingClips: (ofStatus("PENDING")?._count._all ?? 0) + (ofStatus("FLAGGED")?._count._all ?? 0),
        views: mine.reduce((n, m) => n + (m._sum.viewsCount ?? 0), 0),
        estimated: (approvedViews / 1000) * Number(c.cpmRate ?? 0) + approvedClips * Number(c.payPerApproved ?? 0),
      };
    })
    .sort((a, b) => (a.status === "ACTIVE" ? 0 : 1) - (b.status === "ACTIVE" ? 0 : 1));
}

export type MyCampaignStats = NonNullable<Awaited<ReturnType<typeof loadCampaignStats>>>;

/** The viewer's own clips, numbers and accounts inside one campaign. Never anyone else's clips. */
async function loadCampaignStats(userId: string, campaignId: string) {
  const gid = guildId();
  const [c, groups, clips, ranks, application, payouts] = await Promise.all([
    db.campaign.findFirst({ where: { id: campaignId, guildId: gid }, select: { cpmRate: true, payPerApproved: true } }),
    db.submission.groupBy({
      by: ["status"],
      where: { userId, campaignId, guildId: gid, status: { not: "DELETED" } },
      _count: { _all: true },
      _sum: { viewsCount: true },
    }),
    db.submission.findMany({
      where: { userId, campaignId, guildId: gid, status: { not: "DELETED" } },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, shortId: true, platform: true, originalUrl: true, viewsCount: true, likesCount: true, status: true, createdAt: true, reviewNote: true },
    }),
    db.$queryRaw<{ rank: bigint; total: bigint }[]>`
      WITH t AS (
        SELECT "userId", SUM("viewsCount") AS v FROM "Submission"
        WHERE "campaignId" = ${campaignId} AND status = 'APPROVED' GROUP BY "userId"
      )
      SELECT (SELECT COUNT(*) + 1 FROM t WHERE v > me.v) AS rank, (SELECT COUNT(*) FROM t) AS total
      FROM t me WHERE me."userId" = ${userId}`,
    db.campaignApplication.findUnique({
      where: { campaignId_userId: { campaignId, userId } },
      select: {
        status: true,
        accounts: {
          orderBy: { createdAt: "asc" },
          select: { status: true, account: { select: { id: true, platform: true, handle: true, followers: true, status: true } } },
        },
      },
    }),
    db.payout.groupBy({ by: ["status"], where: { userId, campaignId, guildId: gid }, _sum: { amount: true } }),
  ]);
  if (!c) return null;
  const of = (...st: string[]) => groups.filter((g) => st.includes(g.status));
  const count = (...st: string[]) => of(...st).reduce((n, g) => n + g._count._all, 0);
  const views = (...st: string[]) => of(...st).reduce((n, g) => n + (g._sum.viewsCount ?? 0), 0);
  const approved = count("APPROVED");
  const approvedViews = views("APPROVED");
  return {
    total: groups.reduce((n, g) => n + g._count._all, 0),
    approved,
    pending: count("PENDING", "FLAGGED"),
    rejected: count("REJECTED"),
    views: groups.reduce((n, g) => n + (g._sum.viewsCount ?? 0), 0),
    approvedViews,
    pendingViews: views("PENDING", "FLAGGED"),
    estimated: (approvedViews / 1000) * Number(c.cpmRate ?? 0) + approved * Number(c.payPerApproved ?? 0),
    rank: ranks[0] ? { rank: Number(ranks[0].rank), of: Number(ranks[0].total) } : null,
    paid: payouts.filter((p) => p.status === "COMPLETED").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0),
    clips,
    application: application?.status ?? null,
    accounts: (application?.accounts ?? []).map((a) => ({
      id: a.account.id,
      platform: a.account.platform as PlatformKey,
      handle: a.account.handle,
      followers: a.account.followers,
      verified: a.account.status === "VERIFIED",
      status: a.status,
    })),
  };
}
export const campaignStats = cache(loadCampaignStats);

/**
 * Whether the viewer is in a campaign: an approved application, an approved account in it, or a clip
 * already sent to it (clips sent through the bot before applications existed). Pending is not joined.
 */
async function isJoined(campaignId: string, userId: string) {
  const [application, clip] = await Promise.all([
    db.campaignApplication.findUnique({
      where: { campaignId_userId: { campaignId, userId } },
      select: { status: true, accounts: { where: { status: "APPROVED" }, select: { id: true }, take: 1 } },
    }),
    db.submission.findFirst({ where: { campaignId, userId, guildId: guildId(), status: { not: "DELETED" } }, select: { id: true } }),
  ]);
  return application?.status === "APPROVED" || (application?.accounts.length ?? 0) > 0 || clip != null;
}
export const hasJoined = cache(isJoined);

/** Live campaigns the viewer has joined, for the submit form on My clips. */
export async function submittableCampaigns(userId: string) {
  const now = new Date();
  return db.campaign.findMany({
    where: {
      guildId: guildId(),
      status: "ACTIVE",
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
        {
          OR: [
            { applications: { some: { userId, OR: [{ status: "APPROVED" }, { accounts: { some: { status: "APPROVED" } } }] } } },
            { submissions: { some: { userId, status: { not: "DELETED" } } } },
          ],
        },
      ],
    },
    select: { id: true, name: true, brandName: true, platforms: true, requireAccounts: true },
    orderBy: { createdAt: "desc" },
  });
}
