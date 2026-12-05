import "server-only";
import { nanoid } from "nanoid";
import type { Campaign, SocialAccount } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { parseVideoUrl, videoMeta } from "./urls";
import { statsFor, toCard, type CampaignCard } from "./campaigns";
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
    maxAccounts: c.maxAccountsPerCreator,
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
  const max = Number(c.maxAccountsPerCreator || 0);
  if (max > 0 && new Set([...alreadyIn, ...toAdd]).size > max) {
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
export async function earningsByCampaign(userId: string) {
  const rows = await db.submission.groupBy({
    by: ["campaignId"],
    where: { userId, guildId: guildId(), status: "APPROVED" },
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

export async function overview(userId: string) {
  const gid = guildId();
  const [byStatus, accounts, payouts, earnings] = await Promise.all([
    db.submission.groupBy({ by: ["status"], where: { userId, guildId: gid, status: { not: "DELETED" } }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.socialAccount.groupBy({ by: ["status"], where: { userId, guildId: gid, status: { not: "DISCONNECTED" } }, _count: { _all: true } }),
    db.payout.groupBy({ by: ["status"], where: { userId, guildId: gid }, _sum: { amount: true } }),
    earningsByCampaign(userId),
  ]);
  const count = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const paid = payouts.filter((p) => p.status === "COMPLETED").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0);
  const owed = payouts.filter((p) => p.status === "PENDING" || p.status === "PROCESSING").reduce((n, p) => n + Number(p._sum.amount ?? 0), 0);
  return {
    approvedViews: byStatus.find((r) => r.status === "APPROVED")?._sum.viewsCount ?? 0,
    submissions: byStatus.reduce((n, r) => n + r._count._all, 0),
    approved: count("APPROVED"),
    pending: count("PENDING") + count("FLAGGED"),
    rejected: count("REJECTED"),
    verifiedAccounts: accounts.find((a) => a.status === "VERIFIED")?._count._all ?? 0,
    pendingAccounts: accounts.find((a) => a.status === "PENDING")?._count._all ?? 0,
    paid,
    owed,
    estimated: earnings.reduce((n, e) => n + e.estimated, 0),
    earnings,
  };
}

export async function myAccounts(userId: string) {
  return db.socialAccount.findMany({
    where: { guildId: guildId(), userId, status: { not: "DISCONNECTED" } },
    orderBy: [{ status: "desc" }, { createdAt: "asc" }],
  });
}

export async function mySubmissions(userId: string, opts: { status?: string; page?: number } = {}) {
  const page = Math.max(1, opts.page ?? 1);
  const where = {
    userId,
    guildId: guildId(),
    status: opts.status && opts.status !== "ALL" ? (opts.status as "PENDING") : { not: "DELETED" as const },
  };
  const [rows, total] = await Promise.all([
    db.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 25,
      take: 25,
      include: { campaign: { select: { name: true, cpmRate: true, payPerApproved: true, currency: true } } },
    }),
    db.submission.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / 25)) };
}

export async function myPayouts(userId: string) {
  return db.payout.findMany({
    where: { userId, guildId: guildId() },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { campaign: { select: { name: true } } },
  });
}

/** Campaigns the viewer has joined or submitted to, with live stats. */
export async function myCampaigns(userId: string): Promise<(CampaignCard & { joined: string | null; myClips: number })[]> {
  const gid = guildId();
  const [apps, subs] = await Promise.all([
    db.campaignApplication.findMany({ where: { userId, guildId: gid }, select: { campaignId: true, status: true } }),
    db.submission.groupBy({ by: ["campaignId"], where: { userId, guildId: gid, status: { not: "DELETED" } }, _count: { _all: true } }),
  ]);
  const ids = [...new Set([...apps.map((a) => a.campaignId), ...subs.map((s) => s.campaignId)])];
  if (!ids.length) return [];
  const campaigns = await db.campaign.findMany({ where: { id: { in: ids } }, orderBy: { createdAt: "desc" } });
  const stats = await statsFor(campaigns);
  return campaigns.map((c) => ({
    ...toCard(c, stats.get(c.id)!),
    joined: apps.find((a) => a.campaignId === c.id)?.status ?? null,
    myClips: subs.find((s) => s.campaignId === c.id)?._count._all ?? 0,
  }));
}

/** Active campaigns the viewer can submit to (for the submit form). */
export async function submittableCampaigns() {
  const now = new Date();
  return db.campaign.findMany({
    where: {
      guildId: guildId(),
      status: "ACTIVE",
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
    },
    select: { id: true, name: true, brandName: true, platforms: true, requireAccounts: true },
    orderBy: { createdAt: "desc" },
  });
}
