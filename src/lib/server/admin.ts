import "server-only";
import { Prisma, type Campaign, type SubmissionStatus } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { grantCampaignRole, isRemoved } from "./membership";
import { analyticsRequested, clipsReviewed, payoutUpdated } from "./notify";
import { CLIPPER_CAMPAIGNS_SINCE, isOver, statsFor, toDetail, type CampaignDetail } from "./campaigns";
import { campaignImages } from "./campaignImages";
import { clipsPerDay } from "./analytics";
import { nanoid } from "nanoid";
import { parseAmount } from "@/lib/format";
import { videoMeta } from "./urls";
import { parseVideoUrl } from "@/lib/videoUrl";
import { PLATFORMS, platformInfo, type PlatformKey } from "@/lib/platforms";
import { isAccountId } from "@/lib/identity";
import { COLLECTING_ANALYTICS } from "@/lib/clipAnalytics";

export const PAGE = 50;
/** Clips fill a grid two, three or four across, so a page ends on a full row. */
const CLIP_PAGE = 48;

/** Applications, clips and clip analytics waiting for staff, for the admin menu's badges. */
export async function pendingCounts() {
  const gid = guildId();
  const [applications, clips, analytics] = await Promise.all([
    db.campaignApplicationAccount.count({ where: { status: "PENDING", application: { guildId: gid } } }),
    db.submission.count({ where: { guildId: gid, status: { in: ["PENDING", "FLAGGED"] } } }),
    db.analyticsReport.count({ where: { guildId: gid, status: "PENDING" } }),
  ]);
  return { applications, clips, analytics };
}

export async function adminOverview() {
  const gid = guildId();
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [campaigns, subs, week, accounts, applications, payouts, recent, perDay, byPlatform, byCampaign, latestUsers, pastEnd] = await Promise.all([
    db.campaign.groupBy({ by: ["status"], where: { guildId: gid }, _count: { _all: true } }),
    db.submission.groupBy({ by: ["status"], where: { guildId: gid, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.submission.count({ where: { guildId: gid, createdAt: { gte: since } } }),
    db.socialAccount.groupBy({ by: ["status"], where: { guildId: gid }, _count: { _all: true } }),
    db.campaignApplicationAccount.count({ where: { status: "PENDING", application: { guildId: gid } } }),
    db.payout.groupBy({ by: ["status"], where: { guildId: gid }, _sum: { amount: true }, _count: { _all: true } }),
    db.submission.findMany({
      where: { guildId: gid, status: { in: ["PENDING", "FLAGGED"] } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: { select: { username: true, globalName: true, avatarUrl: true } }, campaign: { select: { name: true } } },
    }),
    clipsPerDay(),
    db.submission.groupBy({ by: ["platform"], where: { guildId: gid, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.submission.groupBy({ by: ["campaignId"], where: { guildId: gid, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true }, orderBy: { _count: { campaignId: "desc" } }, take: 8 }),
    db.user.findMany({ orderBy: { updatedAt: "desc" }, take: 8, select: { id: true, username: true, globalName: true, avatarUrl: true, updatedAt: true, createdAt: true } }),
    db.campaign.count({ where: { guildId: gid, status: "ACTIVE", endsAt: { lte: new Date() } } }),
  ]);
  const names = await db.campaign.findMany({ where: { id: { in: byCampaign.map((b) => b.campaignId) } }, select: { id: true, name: true } });
  const sub = (s: SubmissionStatus) => subs.find((r) => r.status === s);
  const account = (s: string) => accounts.find((a) => a.status === s)?._count._all ?? 0;
  return {
    activeCampaigns: (campaigns.find((c) => c.status === "ACTIVE")?._count._all ?? 0) - pastEnd,
    totalCampaigns: campaigns.reduce((n, c) => n + c._count._all, 0),
    pendingClips: (sub("PENDING")?._count._all ?? 0) + (sub("FLAGGED")?._count._all ?? 0),
    totalClips: subs.reduce((n, r) => n + r._count._all, 0),
    clipsThisWeek: week,
    approvedViews: sub("APPROVED")?._sum.viewsCount ?? 0,
    verifiedAccounts: account("VERIFIED"),
    pendingAccounts: account("PENDING"),
    pendingApplications: applications,
    payoutsOwed: payouts.filter((p) => p.status === "PENDING" || p.status === "PROCESSING").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0),
    payoutsPaid: payouts.filter((p) => p.status === "COMPLETED").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0),
    recent,
    perDay,
    approvedClips: sub("APPROVED")?._count._all ?? 0,
    rejectedClips: sub("REJECTED")?._count._all ?? 0,
    byPlatform: byPlatform.map((p) => ({ platform: p.platform as PlatformKey, clips: p._count._all, views: p._sum.viewsCount ?? 0 })).sort((a, b) => b.clips - a.clips),
    byCampaign: byCampaign.map((b) => ({ id: b.campaignId, name: names.find((n) => n.id === b.campaignId)?.name ?? "Deleted campaign", clips: b._count._all, views: b._sum.viewsCount ?? 0 })),
    latestUsers,
  };
}

// ── Campaigns ──────────────────────────────────────────────────────────────────────────────────────

/** Staff see the status they set, plus whether its end date has passed and whether clippers can see it on the board. */
const staffView = (c: Campaign, d: CampaignDetail) => ({
  ...d,
  status: c.status,
  timeLeft: isOver(c) ? "End date passed" : d.timeLeft,
  over: isOver(c),
  onBoard: c.status === "ACTIVE" && !isOver(c) && c.createdAt >= CLIPPER_CAMPAIGNS_SINCE,
});

/** Every campaign with its stats and `toReview`: clips still pending or flagged in it. */
export async function adminCampaigns() {
  const gid = guildId();
  const rows = await db.campaign.findMany({ where: { guildId: gid }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  const [stats, images, waiting] = await Promise.all([
    statsFor(rows),
    campaignImages(),
    db.submission.groupBy({ by: ["campaignId"], where: { guildId: gid, status: { in: ["PENDING", "FLAGGED"] } }, _count: { _all: true } }),
  ]);
  const toReview = new Map(waiting.map((w) => [w.campaignId, w._count._all]));
  return rows.map((c) => ({ ...staffView(c, toDetail(c, stats.get(c.id)!, images[c.id] ?? null)), toReview: toReview.get(c.id) ?? 0 }));
}

export type AdminCampaignRow = Awaited<ReturnType<typeof adminCampaigns>>[number];

export async function adminCampaign(id: string) {
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId() } });
  if (!c) return null;
  const [stats, images] = await Promise.all([statsFor([c]), campaignImages()]);
  return {
    ...staffView(c, toDetail(c, stats.get(c.id)!, images[c.id] ?? null)),
    internalNotes: c.internalNotes,
    minViewsPerCreator: c.minViewsPerCreator ?? 0,
    minViewsPerCampaign: c.minViewsPerCampaign ?? 0,
    maxViewsPerCampaign: c.maxViewsPerCampaign ?? 0,
    discord: {
      roleId: c.roleId,
      channelId: c.channelId,
      submitChannelId: c.submitChannelId,
      logChannelId: c.logChannelId,
      categoryId: c.categoryId,
      budgetVoiceChannelId: c.budgetVoiceChannelId,
    },
    createdBy: c.createdBy,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    closedAt: c.closedAt,
    archivedAt: c.archivedAt,
  };
}

/** Everything the admin campaign page charts and lists. */
export async function adminCampaignInsight(id: string) {
  const gid = guildId();
  const [c, byStatus, perDay, byPlatform, leaders, apps, pending] = await Promise.all([
    db.campaign.findFirst({ where: { id, guildId: gid }, select: { cpmRate: true, payPerApproved: true } }),
    db.submission.groupBy({ by: ["status"], where: { campaignId: id, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    clipsPerDay({ campaignId: id }),
    db.submission.groupBy({ by: ["platform"], where: { campaignId: id, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.$queryRaw<{ userId: string; username: string; globalName: string | null; avatarUrl: string | null; clips: bigint; approved: bigint; views: bigint; approvedViews: bigint }[]>`
      SELECT s."userId", u.username, u."globalName", u."avatarUrl",
        COUNT(*) AS clips,
        COUNT(*) FILTER (WHERE s.status = 'APPROVED') AS approved,
        COALESCE(SUM(s."viewsCount"), 0) AS views,
        COALESCE(SUM(s."viewsCount") FILTER (WHERE s.status = 'APPROVED'), 0) AS "approvedViews"
      FROM "Submission" s JOIN "User" u ON u.id = s."userId"
      WHERE s."campaignId" = ${id} AND s.status <> 'DELETED'
      GROUP BY s."userId", u.username, u."globalName", u."avatarUrl"
      ORDER BY "approvedViews" DESC, clips DESC
      LIMIT 50`,
    db.campaignApplicationAccount.groupBy({ by: ["status"], where: { application: { campaignId: id } }, _count: { _all: true } }),
    db.campaignApplicationAccount.findMany({
      where: { status: "PENDING", application: { campaignId: id } },
      orderBy: { createdAt: "asc" },
      take: 50,
      include: { account: true, application: { include: { user: { select: { id: true, username: true, globalName: true, avatarUrl: true } } } } },
    }),
  ]);
  if (!c) return null;
  const cpm = Number(c.cpmRate ?? 0);
  const bonus = Number(c.payPerApproved ?? 0);
  const st = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const app = (s: string) => apps.find((r) => r.status === s)?._count._all ?? 0;
  return {
    approved: st("APPROVED"),
    pending: st("PENDING") + st("FLAGGED"),
    rejected: st("REJECTED"),
    totalViews: byStatus.reduce((n, r) => n + (r._sum.viewsCount ?? 0), 0),
    perDay,
    byPlatform: byPlatform.map((p) => ({ platform: p.platform as PlatformKey, clips: p._count._all, views: p._sum.viewsCount ?? 0 })).sort((a, b) => b.clips - a.clips),
    leaders: leaders.map((l) => ({
      userId: l.userId,
      name: l.globalName || l.username,
      avatarUrl: l.avatarUrl,
      clips: Number(l.clips),
      approved: Number(l.approved),
      views: Number(l.views),
      approvedViews: Number(l.approvedViews),
      estimated: (Number(l.approvedViews) / 1000) * cpm + Number(l.approved) * bonus,
    })),
    accountsApproved: app("APPROVED"),
    accountsPending: app("PENDING"),
    accountsRejected: app("REJECTED"),
    pendingAccounts: pending,
  };
}

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v ? v : null;
};
// Field names as the form labels them, so errors point at the box to fix.
const LABELS: Record<string, string> = {
  contractValue: "Budget", cpmRate: "Rate per 1,000 views", payPerApproved: "Bonus per approved clip", viewsGoal: "Views goal",
  maxSubmissionsPerUser: "Clips per clipper", maxTotalSubmissions: "Total clips", maxAccountsPerCreator: "Max accounts per clipper",
  minAccountFollowers: "Minimum followers", minViewsPerVideo: "Minimum views per clip", maxViewsPerVideo: "Paid views per clip",
  minViewsPerCreator: "Minimum views per clipper", maxViewsPerCreator: "Paid views per clipper", minViewsPerCampaign: "Minimum views for the campaign",
  maxViewsPerCampaign: "Views cap for the campaign", startsAt: "Starts", endsAt: "Ends",
};
const label = (k: string) => LABELS[k] ?? k;
const int = (f: FormData, k: string) => {
  const v = text(f, k);
  if (v == null) return null;
  const n = parseAmount(v);
  if (n == null) throw new UserError(`${label(k)} must be a whole number, 0 or more. You can write 5k or 1.5m.`);
  if (n > 2_000_000_000) throw new UserError(`${label(k)} is too large.`);
  return Math.floor(n);
};
const decimal = (f: FormData, k: string) => {
  const v = text(f, k);
  if (v == null) return null;
  const n = parseAmount(v);
  if (n == null) throw new UserError(`${label(k)} must be an amount, 0 or more.`);
  if (n >= 1e10) throw new UserError(`${label(k)} is too large.`);
  return n.toFixed(2);
};
/** A Discord id box: empty, or a snowflake. */
const snowflake = (f: FormData, k: string, name: string) => {
  const v = text(f, k);
  if (v == null) return null;
  if (!/^\d{17,20}$/.test(v)) throw new UserError(`${name} must be a Discord id (17 to 20 digits), or empty.`);
  return v;
};
const date = (f: FormData, k: string) => {
  const v = text(f, k);
  if (!v) return null;
  // The campaign form sends UTC ISO times; a value with no zone is read as UTC.
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v : `${v}Z`);
  if (Number.isNaN(d.getTime())) throw new UserError(`${label(k)} isn't a valid date.`);
  return d;
};
const list = (f: FormData, k: string) => f.getAll(k).map(String).filter(Boolean);

type CampaignStatus = "DRAFT" | "ACTIVE" | "PAUSED" | "CLOSED" | "ARCHIVED";
const campaignName = (f: FormData) => {
  const name = text(f, "name");
  if (!name) throw new UserError("Give the campaign a name.");
  if (name.length > 90) throw new UserError("Keep the name under 90 characters.");
  return name;
};
/**
 * The status picker's value plus the "analytics before payout" box. "Collecting analytics" isn't a
 * stored status (the bot doesn't know it): it saves as paused, so no new clips come in, with
 * analytics required.
 */
const campaignStatus = (f: FormData): { status: CampaignStatus; analyticsRequired: boolean } => {
  const status = text(f, "status") ?? "DRAFT";
  if (status === COLLECTING_ANALYTICS) return { status: "PAUSED", analyticsRequired: true };
  if (!["DRAFT", "ACTIVE", "PAUSED", "CLOSED", "ARCHIVED"].includes(status)) throw new UserError("Unknown status.");
  return { status: status as CampaignStatus, analyticsRequired: f.get("analyticsRequired") === "on" };
};
/** The bot reads 0 (or empty) as "no limit" for every view rule, so an empty box saves 0. */
const viewRule = (f: FormData, k: string) => int(f, k) ?? 0;

/** Reads the campaign form. Field names match the Campaign columns. */
export function campaignFromForm(f: FormData) {
  const name = campaignName(f);
  const { status, analyticsRequired } = campaignStatus(f);
  const platforms = list(f, "platforms").filter((p): p is PlatformKey => (PLATFORMS as readonly string[]).includes(p));
  const startsAt = date(f, "startsAt");
  const endsAt = date(f, "endsAt");
  if (startsAt && endsAt && endsAt <= startsAt) throw new UserError("The end date must be after the start date.");
  const viewsGoal = int(f, "viewsGoal");
  return {
    name,
    brandName: text(f, "brandName"),
    description: text(f, "description"),
    status,
    analyticsRequired,
    platforms,
    hashtags: (text(f, "hashtags") ?? "")
      .split(/[\s,]+/)
      .map((h) => h.replace(/^#*/, ""))
      .filter(Boolean)
      .map((h) => `#${h}`),
    guidelines: text(f, "guidelines"),
    instructions: text(f, "instructions"),
    rules: text(f, "rules"),
    internalNotes: text(f, "internalNotes"),
    contractValue: decimal(f, "contractValue"),
    cpmRate: decimal(f, "cpmRate"),
    payPerApproved: decimal(f, "payPerApproved"),
    currency: (text(f, "currency") ?? "USD").toUpperCase().slice(0, 3),
    viewsGoal: viewsGoal == null ? null : BigInt(viewsGoal),
    maxSubmissionsPerUser: int(f, "maxSubmissionsPerUser"),
    maxTotalSubmissions: int(f, "maxTotalSubmissions"),
    requireAccounts: f.get("requireAccounts") === "on",
    applicationMode: f.get("applicationMode") === "MANUAL" ? "MANUAL" : "AUTO",
    maxAccountsPerCreator: int(f, "maxAccountsPerCreator"),
    minAccountFollowers: int(f, "minAccountFollowers"),
    allowedNiches: list(f, "allowedNiches"),
    allowedAudiences: list(f, "allowedAudiences"),
    minViewsPerVideo: viewRule(f, "minViewsPerVideo"),
    maxViewsPerVideo: viewRule(f, "maxViewsPerVideo"),
    minViewsPerCreator: viewRule(f, "minViewsPerCreator"),
    maxViewsPerCreator: viewRule(f, "maxViewsPerCreator"),
    minViewsPerCampaign: viewRule(f, "minViewsPerCampaign"),
    maxViewsPerCampaign: viewRule(f, "maxViewsPerCampaign"),
    roleId: snowflake(f, "roleId", "Campaign role"),
    channelId: snowflake(f, "channelId", "Campaign channel"),
    submitChannelId: snowflake(f, "submitChannelId", "Submit channel"),
    logChannelId: snowflake(f, "logChannelId", "Log channel"),
    categoryId: snowflake(f, "categoryId", "Channel category"),
    budgetVoiceChannelId: snowflake(f, "budgetVoiceChannelId", "Budget voice channel"),
    startsAt,
    endsAt,
  } satisfies Omit<Prisma.CampaignUncheckedCreateInput, "guildId" | "createdBy">;
}

async function assertNameFree(name: string, id: string | null) {
  const clash = await db.campaign.findFirst({ where: { guildId: guildId(), name, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (clash) throw new UserError("Another campaign already uses that name.");
}

/** Updates a campaign, stamping when it was ended or archived if the status moves there now. */
async function updateCampaign(id: string, data: Prisma.CampaignUncheckedUpdateInput & { status: CampaignStatus }) {
  const existing = await db.campaign.findFirst({ where: { id, guildId: guildId() }, select: { status: true, analyticsRequired: true } });
  if (!existing) throw new UserError("That campaign no longer exists.");
  const now = new Date();
  const updated = await db.campaign.update({
    where: { id },
    data: {
      ...data,
      closedAt: data.status === "CLOSED" && existing.status !== "CLOSED" ? now : undefined,
      archivedAt: data.status === "ARCHIVED" && existing.status !== "ARCHIVED" ? now : undefined,
    },
  });
  if (!existing.analyticsRequired && updated.analyticsRequired) analyticsRequested(id);
  return updated;
}

export async function saveCampaign(id: string | null, form: FormData, adminId: string) {
  const data = campaignFromForm(form);
  await assertNameFree(data.name, id);
  if (!id) return db.campaign.create({ data: { ...data, guildId: guildId(), createdBy: adminId } });
  return updateCampaign(id, data);
}

/**
 * The quick editor on the campaign page: name, status, money, view rules and clip limits. Parsed the
 * same way as the full form; fields it doesn't show are left as they are.
 */
export async function quickSaveCampaign(id: string, f: FormData) {
  const name = campaignName(f);
  await assertNameFree(name, id);
  return updateCampaign(id, {
    name,
    ...campaignStatus(f),
    contractValue: decimal(f, "contractValue"),
    cpmRate: decimal(f, "cpmRate"),
    payPerApproved: decimal(f, "payPerApproved"),
    minViewsPerVideo: viewRule(f, "minViewsPerVideo"),
    maxViewsPerVideo: viewRule(f, "maxViewsPerVideo"),
    maxViewsPerCreator: viewRule(f, "maxViewsPerCreator"),
    maxSubmissionsPerUser: int(f, "maxSubmissionsPerUser"),
    maxTotalSubmissions: int(f, "maxTotalSubmissions"),
  });
}

/** The quick status buttons. "Collecting analytics" pauses the campaign and turns analytics on. */
export async function setCampaignStatus(id: string, to: "ACTIVE" | "PAUSED" | "CLOSED" | typeof COLLECTING_ANALYTICS) {
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId() }, select: { id: true, analyticsRequired: true, endsAt: true } });
  if (!c) throw new UserError("That campaign no longer exists.");
  if (to === "ACTIVE" && c.endsAt && c.endsAt <= new Date()) throw new UserError("Its end date has passed. Set a later one under Edit first.");
  const status = to === COLLECTING_ANALYTICS ? "PAUSED" : to;
  if (to === COLLECTING_ANALYTICS && !c.analyticsRequired) analyticsRequested(id);
  await db.campaign.update({
    where: { id },
    data: { status, ...(to === COLLECTING_ANALYTICS ? { analyticsRequired: true } : {}), ...(status === "CLOSED" ? { closedAt: new Date() } : {}) },
  });
}

/** Stops asking a campaign's clippers for analytics; their earnings there can be paid without it. */
export async function stopCollectingAnalytics(id: string) {
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
  if (!c) throw new UserError("That campaign no longer exists.");
  await db.campaign.update({ where: { id }, data: { analyticsRequired: false } });
}

// ── Submissions ────────────────────────────────────────────────────────────────────────────────────

/**
 * `status` is a clip status, or ELIGIBLE / BELOW: live clips (approved or pending) at or under the
 * campaign's minimum views per video, `minViews`, the way the bot dashboard splits them.
 */
export type SubmissionFilter = { status?: string; campaign?: string; platform?: string; q?: string; page?: number; user?: string; minViews?: number };

const LIVE: SubmissionStatus[] = ["APPROVED", "PENDING"];

function statusWhere(status: string | undefined, minViews = 0): Prisma.SubmissionWhereInput {
  if (status === "ELIGIBLE") return { status: { in: LIVE }, viewsCount: { gte: minViews } };
  if (status === "BELOW") return { status: { in: LIVE }, viewsCount: { lt: minViews } };
  return { status: status && status !== "ALL" ? (status as SubmissionStatus) : { not: "DELETED" } };
}

/** How many of a campaign's clips fall under each filter chip on its clips page. */
export async function campaignClipCounts(campaignId: string, minViews: number) {
  const where = { guildId: guildId(), campaignId };
  const [byStatus, eligible] = await Promise.all([
    db.submission.groupBy({ by: ["status"], where: { ...where, status: { not: "DELETED" } }, _count: { _all: true } }),
    db.submission.count({ where: { ...where, ...statusWhere("ELIGIBLE", minViews) } }),
  ]);
  const n = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const all = byStatus.reduce((sum, r) => sum + r._count._all, 0);
  return { ALL: all, PENDING: n("PENDING"), APPROVED: n("APPROVED"), REJECTED: n("REJECTED"), FLAGGED: n("FLAGGED"), ELIGIBLE: eligible, BELOW: n("PENDING") + n("APPROVED") - eligible };
}

export async function adminSubmissions(f: SubmissionFilter) {
  const page = Math.max(1, f.page ?? 1);
  const q = f.q?.trim();
  const where: Prisma.SubmissionWhereInput = {
    guildId: guildId(),
    ...statusWhere(f.status, f.minViews),
    ...(f.campaign ? { campaignId: f.campaign } : {}),
    ...(f.user ? { userId: f.user } : {}),
    ...(f.platform && (PLATFORMS as readonly string[]).includes(f.platform) ? { platform: f.platform as PlatformKey } : {}),
    ...(q
      ? {
          OR: [
            { shortId: { contains: q, mode: "insensitive" } },
            { originalUrl: { contains: q, mode: "insensitive" } },
            { creatorHandle: { contains: q, mode: "insensitive" } },
            { user: { username: { contains: q, mode: "insensitive" } } },
            { user: { globalName: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    db.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * CLIP_PAGE,
      take: CLIP_PAGE,
      include: {
        user: { select: { id: true, username: true, globalName: true, avatarUrl: true } },
        campaign: { select: { id: true, name: true, cpmRate: true, payPerApproved: true, currency: true } },
      },
    }),
    db.submission.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / CLIP_PAGE)) };
}

const COUNTER: Partial<Record<SubmissionStatus, "approvedSubmissions" | "rejectedSubmissions">> = {
  APPROVED: "approvedSubmissions",
  REJECTED: "rejectedSubmissions",
};

/** Moves submissions to a new status, keeping the bot's Member counters in step with real changes. */
export async function reviewSubmissions(ids: string[], status: SubmissionStatus, adminId: string, note?: string | null) {
  if (!ids.length) throw new UserError("Select at least one clip.");
  const rows = await db.submission.findMany({ where: { id: { in: ids }, guildId: guildId() }, select: { id: true, status: true, userId: true, guildId: true } });
  const changing = rows.filter((r) => r.status !== status);
  if (!changing.length) return 0;
  await db.$transaction(async (tx) => {
    await tx.submission.updateMany({
      where: { id: { in: changing.map((r) => r.id) } },
      data: { status, reviewedBy: adminId, reviewedAt: new Date(), ...(note !== undefined ? { reviewNote: note || null } : {}) },
    });
    for (const r of changing) {
      const dec = COUNTER[r.status];
      const inc = COUNTER[status];
      if (!dec && !inc) continue;
      await tx.member.updateMany({
        where: { guildId: r.guildId, userId: r.userId },
        data: { ...(dec ? { [dec]: { decrement: 1 } } : {}), ...(inc ? { [inc]: { increment: 1 } } : {}) },
      });
    }
  });
  clipsReviewed(changing.map((r) => r.id), status, note);
  return changing.length;
}

export async function setSubmissionViews(id: string, views: number, likes: number | null) {
  if (!Number.isFinite(views) || views < 0 || views > 2_000_000_000) throw new UserError("Views must be a whole number.");
  if (likes != null && (!Number.isFinite(likes) || likes < 0 || likes > 2_000_000_000)) throw new UserError("Likes must be a whole number.");
  const s = await db.submission.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
  if (!s) throw new UserError("That clip no longer exists.");
  await db.submission.update({ where: { id }, data: { viewsCount: Math.floor(views), ...(likes != null ? { likesCount: Math.floor(likes) } : {}) } });
}

/**
 * Staff add a clip to a campaign for a clipper: a video posted outside the site, or one the bot missed.
 * Skips the clipper-side limits (live status, clips per clipper, account checks) but never takes the same
 * video twice in one campaign. Approved clips are stamped as reviewed by the admin.
 */
/** A clipper staff can add clips for, with the accounts they joined the campaign with. */
export type CampaignClipper = { id: string; name: string; username: string; accounts: { platform: PlatformKey; handle: string }[] };

/**
 * Everyone in a campaign, for the staff "Add clips" picker: clippers who applied or joined (minus
 * declined ones with no approved account) and anyone who already has clips in it.
 */
export async function campaignClippers(campaignId: string): Promise<CampaignClipper[]> {
  const [apps, posters] = await Promise.all([
    db.campaignApplication.findMany({
      where: { campaignId },
      select: {
        status: true,
        user: { select: { id: true, username: true, globalName: true } },
        accounts: { select: { status: true, account: { select: { platform: true, handle: true } } } },
      },
    }),
    db.submission.findMany({
      where: { campaignId, status: { not: "DELETED" } },
      distinct: ["userId"],
      select: { user: { select: { id: true, username: true, globalName: true } } },
    }),
  ]);
  const out = new Map<string, CampaignClipper>();
  const add = (u: { id: string; username: string; globalName: string | null }) => {
    if (!out.has(u.id)) out.set(u.id, { id: u.id, name: u.globalName || u.username, username: u.username, accounts: [] });
    return out.get(u.id)!;
  };
  for (const a of apps) {
    const approved = a.accounts.filter((x) => x.status === "APPROVED");
    if (a.status === "REJECTED" && !approved.length) continue;
    const c = add(a.user);
    for (const x of approved.length ? approved : a.accounts) c.accounts.push({ platform: x.account.platform as PlatformKey, handle: x.account.handle });
  }
  for (const p of posters) add(p.user);
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export type AddClipsOutcome = { added: number; problems: { url: string; error: string }[] };

/**
 * Staff adding clips for a clipper: one link or many, one per line. Skips the clipper-side checks
 * (owner, limits, joined); a bad or duplicate link is reported and the rest still go in.
 */
export async function adminAddClips(campaignId: string, f: FormData, adminId: string): Promise<AddClipsOutcome> {
  const gid = guildId();
  const campaign = await db.campaign.findFirst({ where: { id: campaignId, guildId: gid }, select: { id: true, platforms: true } });
  if (!campaign) throw new UserError("That campaign no longer exists.");

  const who = (text(f, "clipper") === "other" ? text(f, "clipperOther") : text(f, "clipper"))?.replace(/^@/, "") ?? "";
  if (!who) throw new UserError("Pick the clipper, or enter their Discord user id or username.");
  const user = isAccountId(who)
    ? await db.user.findUnique({ where: { id: who }, select: { id: true } })
    : await db.user.findFirst({ where: { username: { equals: who, mode: "insensitive" } }, select: { id: true } });
  if (!user) throw new UserError("No one with that Discord id or username has used the bot or the site yet.");

  // One link per line; a line of several links split on spaces or commas. A line with other words
  // in it stays whole, so it's reported once rather than word by word.
  const links = [
    ...new Set(
      (text(f, "urls") ?? "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .flatMap((l) => {
          const parts = l.split(/[\s,]+/).filter(Boolean);
          return parts.every((x) => /[./]/.test(x)) ? parts : [l];
        }),
    ),
  ].slice(0, 50);
  if (!links.length) throw new UserError("Paste at least one video link.");
  const status = f.get("status") === "APPROVED" ? "APPROVED" : "PENDING";
  // Views and likes only make sense for a single clip; with several, each starts at 0 until synced.
  const views = links.length === 1 ? (int(f, "views") ?? 0) : 0;
  const likes = links.length === 1 ? (int(f, "likes") ?? 0) : 0;
  const accounts = await db.socialAccount.findMany({ where: { guildId: gid, userId: user.id, status: "VERIFIED" }, select: { platform: true, handle: true } });

  const out: AddClipsOutcome = { added: 0, problems: [] };
  const seen = new Set<string>();
  for (const url of links) {
    const parsed = parseVideoUrl(url);
    if (!parsed.ok) {
      out.problems.push({ url, error: parsed.error });
      continue;
    }
    if (seen.has(parsed.normalizedUrl)) continue;
    seen.add(parsed.normalizedUrl);
    if (campaign.platforms.length && !campaign.platforms.includes(parsed.platform)) {
      out.problems.push({ url, error: `This campaign takes ${campaign.platforms.map((p) => platformInfo[p as PlatformKey].short).join(", ")} clips only. Add the platform in the campaign settings first.` });
      continue;
    }
    const dupe = await db.submission.findUnique({ where: { normalizedUrl_campaignId: { normalizedUrl: parsed.normalizedUrl, campaignId } }, select: { id: true } });
    if (dupe) {
      out.problems.push({ url, error: "Already in this campaign." });
      continue;
    }
    const meta = await videoMeta(parsed.platform, parsed.url);
    const now = new Date();
    try {
      await db.$transaction(async (tx) => {
        await tx.submission.create({
          data: {
            shortId: nanoid(10),
            guildId: gid,
            userId: user.id,
            campaignId,
            platform: parsed.platform,
            originalUrl: parsed.url,
            normalizedUrl: parsed.normalizedUrl,
            notes: "Added by staff",
            thumbnailUrl: meta.thumbnailUrl,
            creatorHandle: meta.ownerHandle ?? accounts.find((a) => a.platform === parsed.platform)?.handle ?? null,
            viewsCount: views,
            likesCount: likes,
            status,
            ...(status === "APPROVED" ? { reviewedBy: adminId, reviewedAt: now } : {}),
          },
        });
        await tx.member.updateMany({ where: { guildId: gid, userId: user.id }, data: { totalSubmissions: { increment: 1 } } });
      });
      out.added++;
    } catch (e) {
      if ((e as { code?: string })?.code !== "P2002") throw e;
      out.problems.push({ url, error: "Already in this campaign." });
    }
  }
  return out;
}

// ── Clippers, accounts, applications, payouts ──────────────────────────────────────────────────────

export const USER_FILTERS = { all: "Everyone", server: "In the server", left: "Left the server", accounts: "Connected an account", clips: "Submitted clips" } as const;
export const USER_SORTS = { active: "Last active", views: "Most views", clips: "Most clips", joined: "Newest" } as const;
export type UserFilter = keyof typeof USER_FILTERS;
export type UserSort = keyof typeof USER_SORTS;

type UserRow = {
  id: string; username: string; globalName: string | null; avatarUrl: string | null;
  firstSeen: Date; lastActive: Date; joined: Date | null; hasLeft: boolean | null;
  clips: bigint; approved: bigint; views: bigint; accounts: bigint; followers: bigint; earned: number | null;
};

/** Everyone the bot or the site has seen, with their activity and clip totals. */
export async function adminUsers(opts: { q?: string; page?: number; filter?: string; sort?: string }) {
  const page = Math.max(1, opts.page ?? 1);
  const q = opts.q?.trim() || null;
  const filter: UserFilter = opts.filter && opts.filter in USER_FILTERS ? (opts.filter as UserFilter) : "all";
  const sort: UserSort = opts.sort && opts.sort in USER_SORTS ? (opts.sort as UserSort) : "active";
  const gid = guildId();
  const order = {
    active: Prisma.sql`u."updatedAt" DESC`,
    views: Prisma.sql`views DESC, clips DESC`,
    clips: Prisma.sql`clips DESC, views DESC`,
    joined: Prisma.sql`u."createdAt" DESC`,
  }[sort];
  const where = Prisma.sql`
    (${q}::text IS NULL OR u.username ILIKE '%' || ${q} || '%' OR u."globalName" ILIKE '%' || ${q} || '%' OR u.id = ${q})
    AND (${filter} <> 'server' OR (m.id IS NOT NULL AND m."hasLeft" = false))
    AND (${filter} <> 'left' OR m."hasLeft" = true)
    AND (${filter} <> 'accounts' OR EXISTS (SELECT 1 FROM "SocialAccount" a WHERE a."userId" = u.id AND a."guildId" = ${gid} AND a.status = 'VERIFIED'))
    AND (${filter} <> 'clips' OR EXISTS (SELECT 1 FROM "Submission" s WHERE s."userId" = u.id AND s."guildId" = ${gid} AND s.status <> 'DELETED'))`;
  const [rows, count] = await Promise.all([
    db.$queryRaw<UserRow[]>`
      SELECT u.id, u.username, u."globalName", u."avatarUrl", u."createdAt" AS "firstSeen", u."updatedAt" AS "lastActive",
        m."createdAt" AS joined, m."hasLeft" AS "hasLeft",
        COALESCE(st.clips, 0) AS clips, COALESCE(st.approved, 0) AS approved, COALESCE(st.views, 0) AS views,
        st.earned::float8 AS earned,
        (SELECT COUNT(*) FROM "SocialAccount" a WHERE a."userId" = u.id AND a."guildId" = ${gid} AND a.status = 'VERIFIED') AS accounts,
        (SELECT COALESCE(SUM(a.followers), 0) FROM "SocialAccount" a WHERE a."userId" = u.id AND a."guildId" = ${gid} AND a.status = 'VERIFIED') AS followers
      FROM "User" u
      LEFT JOIN "Member" m ON m."userId" = u.id AND m."guildId" = ${gid}
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS clips,
          COUNT(*) FILTER (WHERE s.status = 'APPROVED') AS approved,
          COALESCE(SUM(s."viewsCount") FILTER (WHERE s.status = 'APPROVED'), 0) AS views,
          SUM(CASE WHEN s.status = 'APPROVED' THEN s."viewsCount" / 1000.0 * COALESCE(c."cpmRate", 0) + COALESCE(c."payPerApproved", 0) ELSE 0 END) AS earned
        FROM "Submission" s JOIN "Campaign" c ON c.id = s."campaignId"
        WHERE s."userId" = u.id AND s."guildId" = ${gid} AND s.status <> 'DELETED'
      ) st ON true
      WHERE ${where}
      ORDER BY ${order}
      LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`,
    db.$queryRaw<{ n: bigint }[]>`
      SELECT COUNT(*) AS n FROM "User" u LEFT JOIN "Member" m ON m."userId" = u.id AND m."guildId" = ${gid} WHERE ${where}`,
  ]);
  const total = Number(count[0]?.n ?? 0);
  return {
    rows: rows.map((r) => ({
      ...r,
      clips: Number(r.clips),
      approved: Number(r.approved),
      views: Number(r.views),
      accounts: Number(r.accounts),
      followers: Number(r.followers),
      earned: r.earned ?? 0,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE)),
    filter,
    sort,
  };
}

/** One person's full record: activity, accounts, applications, clips, money. */
export async function adminUser(userId: string) {
  const gid = guildId();
  const [user, member, accounts, payouts, byCampaign, applications, recent, perDay] = await Promise.all([
    db.user.findUnique({ where: { id: userId } }),
    db.member.findUnique({ where: { guildId_userId: { guildId: gid, userId } } }),
    db.socialAccount.findMany({ where: { guildId: gid, userId }, orderBy: [{ status: "desc" }, { createdAt: "desc" }] }),
    db.payout.findMany({ where: { guildId: gid, userId }, orderBy: { createdAt: "desc" }, include: { campaign: { select: { name: true } } } }),
    db.submission.groupBy({ by: ["campaignId", "status"], where: { guildId: gid, userId, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.campaignApplication.findMany({
      where: { guildId: gid, userId },
      orderBy: { createdAt: "desc" },
      include: { campaign: { select: { id: true, name: true } }, accounts: { include: { account: { select: { platform: true, handle: true, followers: true } } } } },
    }),
    db.submission.findMany({
      where: { guildId: gid, userId, status: { not: "DELETED" } },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { campaign: { select: { name: true } } },
    }),
    clipsPerDay({ userId }),
  ]);
  if (!user) return null;
  const campaignIds = [...new Set(byCampaign.map((r) => r.campaignId))];
  const campaigns = await db.campaign.findMany({ where: { id: { in: campaignIds } }, select: { id: true, name: true, status: true, cpmRate: true, payPerApproved: true, currency: true } });
  const perCampaign = campaigns
    .map((c) => {
      const rows = byCampaign.filter((r) => r.campaignId === c.id);
      const of = (s: string) => rows.find((r) => r.status === s);
      const approved = of("APPROVED")?._count._all ?? 0;
      const approvedViews = of("APPROVED")?._sum.viewsCount ?? 0;
      return {
        id: c.id,
        name: c.name,
        status: c.status,
        currency: c.currency,
        clips: rows.reduce((n, r) => n + r._count._all, 0),
        approved,
        pending: (of("PENDING")?._count._all ?? 0) + (of("FLAGGED")?._count._all ?? 0),
        rejected: of("REJECTED")?._count._all ?? 0,
        views: rows.reduce((n, r) => n + (r._sum.viewsCount ?? 0), 0),
        approvedViews,
        estimated: (approvedViews / 1000) * Number(c.cpmRate ?? 0) + approved * Number(c.payPerApproved ?? 0),
      };
    })
    .sort((a, b) => b.approvedViews - a.approvedViews);
  return { user, member, accounts, payouts, perCampaign, applications, recent, perDay };
}

export async function adminAccounts(opts: { status?: string; platform?: string; q?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const q = opts.q?.trim();
  const where: Prisma.SocialAccountWhereInput = {
    guildId: guildId(),
    ...(opts.status && opts.status !== "ALL" ? { status: opts.status as "VERIFIED" } : { status: { not: "DISCONNECTED" } }),
    ...(opts.platform && (PLATFORMS as readonly string[]).includes(opts.platform) ? { platform: opts.platform as PlatformKey } : {}),
    ...(q ? { OR: [{ handle: { contains: q.toLowerCase().replace(/^@/, "") } }, { user: { username: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    db.socialAccount.findMany({
      where,
      orderBy: [{ verifiedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: { user: { select: { id: true, username: true, globalName: true, avatarUrl: true } } },
    }),
    db.socialAccount.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE)) };
}

export async function adminDisconnectAccount(id: string) {
  const a = await db.socialAccount.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
  if (!a) throw new UserError("That account no longer exists.");
  await db.socialAccount.update({ where: { id }, data: { status: "DISCONNECTED", codeExpiresAt: null } });
}

export async function adminApplications(status: "PENDING" | "APPROVED" | "REJECTED" = "PENDING") {
  return db.campaignApplicationAccount.findMany({
    where: { status, application: { guildId: guildId() } },
    orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" },
    take: 200,
    include: {
      account: true,
      application: { include: { campaign: { select: { id: true, name: true } }, user: { select: { id: true, username: true, globalName: true, avatarUrl: true } } } },
    },
  });
}

/**
 * Approves or declines one account in a campaign. A decline's `note` is the reason the clipper sees;
 * it is kept on the application, the same field the bot's reviews write. Approving an account of someone
 * who was removed from the campaign lets them back in with it; declining one leaves the removal in place.
 */
export async function reviewApplicationAccount(id: string, approve: boolean, adminId: string, note?: string) {
  const row = await db.campaignApplicationAccount.findFirst({
    where: { id, application: { guildId: guildId() } },
    include: { application: { include: { campaign: { select: { name: true, roleId: true } } } }, account: { select: { platform: true, handle: true } } },
  });
  if (!row) throw new UserError("That application no longer exists.");
  const removed = isRemoved(row.application.reviewedBy);
  if (removed && !approve) throw new UserError("They're already removed from this campaign.");
  await db.$transaction(async (tx) => {
    await tx.campaignApplicationAccount.update({ where: { id }, data: { status: approve ? "APPROVED" : "REJECTED" } });
    const statuses = await tx.campaignApplicationAccount.findMany({ where: { applicationId: row.applicationId }, select: { status: true } });
    const overall = statuses.some((s) => s.status === "APPROVED") ? "APPROVED" : statuses.some((s) => s.status === "PENDING") ? "PENDING" : "REJECTED";
    await tx.campaignApplication.update({
      where: { id: row.applicationId },
      data: { status: overall, reviewedBy: adminId, reviewedAt: new Date(), ...(approve ? (removed ? { reviewNote: null } : {}) : { reviewNote: note || null }) },
    });
  });
  if (removed) await grantCampaignRole(row.application.userId, row.application.campaign.roleId, "Let back into campaign on viralytics.online");
  return row;
}

export async function adminPayouts(status?: string) {
  return db.payout.findMany({
    where: { guildId: guildId(), ...(status && status !== "ALL" ? { status: status as "PENDING" } : {}) },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { id: true, username: true, globalName: true, avatarUrl: true } }, campaign: { select: { name: true } } },
  });
}

export async function createPayout(form: FormData, adminId: string) {
  const userId = String(form.get("userId") ?? "").trim();
  const amount = Number(String(form.get("amount") ?? "").replace(/[$,]/g, ""));
  if (!isAccountId(userId)) throw new UserError("Enter the clipper's account id: their Discord id, or the google- id on their page.");
  if (!Number.isFinite(amount) || amount <= 0) throw new UserError("Enter an amount above zero.");
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new UserError("No clipper with that Discord id has used Viralytics yet.");
  const campaignId = String(form.get("campaignId") ?? "") || null;
  if (campaignId && !(await db.campaign.findFirst({ where: { id: campaignId, guildId: guildId() }, select: { id: true } }))) {
    throw new UserError("That campaign doesn't exist.");
  }
  return db.payout.create({
    data: {
      guildId: guildId(),
      userId,
      campaignId,
      amount: amount.toFixed(2),
      currency: String(form.get("currency") || "USD").toUpperCase().slice(0, 3),
      paymentMethod: String(form.get("paymentMethod") ?? "").trim() || null,
      note: String(form.get("note") ?? "").trim() || null,
      processedBy: adminId,
    },
  });
}

export async function setPayoutStatus(id: string, status: "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED", adminId: string, transactionId?: string | null) {
  const p = await db.payout.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
  if (!p) throw new UserError("That payout no longer exists.");
  await db.payout.update({
    where: { id },
    data: {
      status,
      processedBy: adminId,
      ...(status === "COMPLETED" ? { processedAt: new Date() } : {}),
      ...(transactionId ? { transactionId } : {}),
    },
  });
  payoutUpdated(id);
}
