import "server-only";
import type { Prisma, SubmissionStatus } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { statsFor, toDetail } from "./campaigns";
import { PLATFORMS, type PlatformKey } from "@/lib/platforms";

export const PAGE = 50;

export async function adminOverview() {
  const gid = guildId();
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [campaigns, subs, week, members, accounts, applications, payouts, recent] = await Promise.all([
    db.campaign.groupBy({ by: ["status"], where: { guildId: gid }, _count: { _all: true } }),
    db.submission.groupBy({ by: ["status"], where: { guildId: gid, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.submission.count({ where: { guildId: gid, createdAt: { gte: since } } }),
    db.member.count({ where: { guildId: gid, hasLeft: false } }),
    db.socialAccount.groupBy({ by: ["status"], where: { guildId: gid }, _count: { _all: true } }),
    db.campaignApplicationAccount.count({ where: { status: "PENDING", application: { guildId: gid } } }),
    db.payout.groupBy({ by: ["status"], where: { guildId: gid }, _sum: { amount: true }, _count: { _all: true } }),
    db.submission.findMany({
      where: { guildId: gid, status: { in: ["PENDING", "FLAGGED"] } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: { select: { username: true, globalName: true, avatarUrl: true } }, campaign: { select: { name: true } } },
    }),
  ]);
  const sub = (s: SubmissionStatus) => subs.find((r) => r.status === s);
  return {
    activeCampaigns: campaigns.find((c) => c.status === "ACTIVE")?._count._all ?? 0,
    totalCampaigns: campaigns.reduce((n, c) => n + c._count._all, 0),
    pendingClips: (sub("PENDING")?._count._all ?? 0) + (sub("FLAGGED")?._count._all ?? 0),
    totalClips: subs.reduce((n, r) => n + r._count._all, 0),
    clipsThisWeek: week,
    approvedViews: sub("APPROVED")?._sum.viewsCount ?? 0,
    members,
    verifiedAccounts: accounts.find((a) => a.status === "VERIFIED")?._count._all ?? 0,
    pendingAccounts: accounts.find((a) => a.status === "PENDING")?._count._all ?? 0,
    pendingApplications: applications,
    payoutsOwed: payouts.filter((p) => p.status === "PENDING" || p.status === "PROCESSING").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0),
    payoutsPaid: payouts.filter((p) => p.status === "COMPLETED").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0),
    recent,
  };
}

// ── Campaigns ──────────────────────────────────────────────────────────────────────────────────────

export async function adminCampaigns() {
  const rows = await db.campaign.findMany({ where: { guildId: guildId() }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  const stats = await statsFor(rows);
  return rows.map((c) => toDetail(c, stats.get(c.id)!));
}

export async function adminCampaign(id: string) {
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId() } });
  if (!c) return null;
  const stats = await statsFor([c]);
  return { ...toDetail(c, stats.get(c.id)!), internalNotes: c.internalNotes, roleId: c.roleId };
}

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v ? v : null;
};
const int = (f: FormData, k: string) => {
  const v = text(f, k);
  if (v == null) return null;
  const n = Number(v.replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) throw new UserError(`${k} must be a positive number.`);
  return Math.floor(n);
};
const decimal = (f: FormData, k: string) => {
  const v = text(f, k);
  if (v == null) return null;
  const n = Number(v.replace(/[$,]/g, ""));
  if (!Number.isFinite(n) || n < 0) throw new UserError(`${k} must be a positive amount.`);
  return n.toFixed(2);
};
const date = (f: FormData, k: string) => {
  const v = text(f, k);
  if (!v) return null;
  // datetime-local has no zone; the form labels these times as UTC.
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v : `${v}Z`);
  if (Number.isNaN(d.getTime())) throw new UserError(`${k} isn't a valid date.`);
  return d;
};
const list = (f: FormData, k: string) => f.getAll(k).map(String).filter(Boolean);

/** Reads the campaign form. Field names match the Campaign columns. */
export function campaignFromForm(f: FormData) {
  const name = text(f, "name");
  if (!name) throw new UserError("Give the campaign a name.");
  if (name.length > 90) throw new UserError("Keep the name under 90 characters.");
  const status = text(f, "status") ?? "DRAFT";
  if (!["DRAFT", "ACTIVE", "PAUSED", "CLOSED", "ARCHIVED"].includes(status)) throw new UserError("Unknown status.");
  const platforms = list(f, "platforms").filter((p): p is PlatformKey => (PLATFORMS as readonly string[]).includes(p));
  const startsAt = date(f, "startsAt");
  const endsAt = date(f, "endsAt");
  if (startsAt && endsAt && endsAt <= startsAt) throw new UserError("The end date must be after the start date.");
  const viewsGoal = int(f, "viewsGoal");
  return {
    name,
    brandName: text(f, "brandName"),
    description: text(f, "description"),
    status: status as "DRAFT" | "ACTIVE" | "PAUSED" | "CLOSED" | "ARCHIVED",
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
    minViewsPerVideo: int(f, "minViewsPerVideo") ?? 0,
    maxViewsPerVideo: int(f, "maxViewsPerVideo") ?? 0,
    startsAt,
    endsAt,
  } satisfies Omit<Prisma.CampaignUncheckedCreateInput, "guildId" | "createdBy">;
}

export async function saveCampaign(id: string | null, form: FormData, adminId: string) {
  const data = campaignFromForm(form);
  const gid = guildId();
  const clash = await db.campaign.findFirst({ where: { guildId: gid, name: data.name, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (clash) throw new UserError("Another campaign already uses that name.");
  if (!id) return db.campaign.create({ data: { ...data, guildId: gid, createdBy: adminId } });
  const existing = await db.campaign.findFirst({ where: { id, guildId: gid }, select: { status: true } });
  if (!existing) throw new UserError("That campaign no longer exists.");
  const now = new Date();
  return db.campaign.update({
    where: { id },
    data: {
      ...data,
      closedAt: data.status === "CLOSED" && existing.status !== "CLOSED" ? now : undefined,
      archivedAt: data.status === "ARCHIVED" && existing.status !== "ARCHIVED" ? now : undefined,
    },
  });
}

export async function setCampaignStatus(id: string, status: "ACTIVE" | "PAUSED" | "CLOSED") {
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
  if (!c) throw new UserError("That campaign no longer exists.");
  await db.campaign.update({ where: { id }, data: { status, ...(status === "CLOSED" ? { closedAt: new Date() } : {}) } });
}

// ── Submissions ────────────────────────────────────────────────────────────────────────────────────

export type SubmissionFilter = { status?: string; campaign?: string; platform?: string; q?: string; page?: number; user?: string };

export async function adminSubmissions(f: SubmissionFilter) {
  const page = Math.max(1, f.page ?? 1);
  const q = f.q?.trim();
  const where: Prisma.SubmissionWhereInput = {
    guildId: guildId(),
    status: f.status && f.status !== "ALL" ? (f.status as SubmissionStatus) : { not: "DELETED" },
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
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: {
        user: { select: { id: true, username: true, globalName: true, avatarUrl: true } },
        campaign: { select: { id: true, name: true, cpmRate: true, payPerApproved: true, currency: true } },
      },
    }),
    db.submission.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE)) };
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
  return changing.length;
}

export async function setSubmissionViews(id: string, views: number, likes: number | null) {
  if (!Number.isFinite(views) || views < 0 || views > 2_000_000_000) throw new UserError("Views must be a whole number.");
  const s = await db.submission.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
  if (!s) throw new UserError("That clip no longer exists.");
  await db.submission.update({ where: { id }, data: { viewsCount: Math.floor(views), ...(likes != null ? { likesCount: Math.floor(likes) } : {}) } });
}

// ── Clippers, accounts, applications, payouts ──────────────────────────────────────────────────────

export async function adminClippers(opts: { q?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const q = opts.q?.trim() || null;
  const gid = guildId();
  const rows = await db.$queryRaw<
    { id: string; username: string; globalName: string | null; avatarUrl: string | null; joined: Date; clips: bigint; approved: bigint; views: bigint; accounts: bigint }[]
  >`
    SELECT u.id, u.username, u."globalName", u."avatarUrl", m."createdAt" AS joined,
      (SELECT COUNT(*) FROM "Submission" s WHERE s."userId" = u.id AND s."guildId" = ${gid} AND s.status <> 'DELETED') AS clips,
      (SELECT COUNT(*) FROM "Submission" s WHERE s."userId" = u.id AND s."guildId" = ${gid} AND s.status = 'APPROVED') AS approved,
      (SELECT COALESCE(SUM(s."viewsCount"), 0) FROM "Submission" s WHERE s."userId" = u.id AND s."guildId" = ${gid} AND s.status = 'APPROVED') AS views,
      (SELECT COUNT(*) FROM "SocialAccount" a WHERE a."userId" = u.id AND a."guildId" = ${gid} AND a.status = 'VERIFIED') AS accounts
    FROM "Member" m JOIN "User" u ON u.id = m."userId"
    WHERE m."guildId" = ${gid} AND m."hasLeft" = false
      AND (${q}::text IS NULL OR u.username ILIKE '%' || ${q} || '%' OR u."globalName" ILIKE '%' || ${q} || '%' OR u.id = ${q})
    ORDER BY views DESC, clips DESC, m."createdAt" DESC
    LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`;
  const total = await db.member.count({
    where: {
      guildId: gid,
      hasLeft: false,
      ...(q ? { OR: [{ user: { username: { contains: q, mode: "insensitive" } } }, { user: { globalName: { contains: q, mode: "insensitive" } } }, { userId: q }] } : {}),
    },
  });
  return {
    rows: rows.map((r) => ({ ...r, clips: Number(r.clips), approved: Number(r.approved), views: Number(r.views), accounts: Number(r.accounts) })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE)),
  };
}

export async function adminClipper(userId: string) {
  const gid = guildId();
  const [user, member, accounts, payouts, byCampaign] = await Promise.all([
    db.user.findUnique({ where: { id: userId } }),
    db.member.findUnique({ where: { guildId_userId: { guildId: gid, userId } } }),
    db.socialAccount.findMany({ where: { guildId: gid, userId }, orderBy: { createdAt: "desc" } }),
    db.payout.findMany({ where: { guildId: gid, userId }, orderBy: { createdAt: "desc" }, include: { campaign: { select: { name: true } } } }),
    db.submission.groupBy({ by: ["campaignId", "status"], where: { guildId: gid, userId, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
  ]);
  if (!user) return null;
  return { user, member, accounts, payouts, byCampaign };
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

export async function reviewApplicationAccount(id: string, approve: boolean, adminId: string) {
  const row = await db.campaignApplicationAccount.findFirst({ where: { id, application: { guildId: guildId() } }, include: { application: true } });
  if (!row) throw new UserError("That application no longer exists.");
  await db.$transaction(async (tx) => {
    await tx.campaignApplicationAccount.update({ where: { id }, data: { status: approve ? "APPROVED" : "REJECTED" } });
    const statuses = await tx.campaignApplicationAccount.findMany({ where: { applicationId: row.applicationId }, select: { status: true } });
    const overall = statuses.some((s) => s.status === "APPROVED") ? "APPROVED" : statuses.some((s) => s.status === "PENDING") ? "PENDING" : "REJECTED";
    await tx.campaignApplication.update({ where: { id: row.applicationId }, data: { status: overall, reviewedBy: adminId, reviewedAt: new Date() } });
  });
  return row.application;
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
  if (!/^\d{5,25}$/.test(userId)) throw new UserError("Enter the clipper's Discord user id.");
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
}
