import "server-only";
import { cache } from "react";
import { nanoid } from "nanoid";
import type { Campaign, Prisma, SocialAccount } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { SORRY, UserError } from "./result";
import { grantCampaignRole, isRemoved, REMOVED_MESSAGE, removalFrom, removedApplication } from "./membership";
import { accountsApplied, clipsSubmitted, payoutRequested, reportError } from "./notify";
import { videoMeta, type VideoMeta } from "./urls";
import { parseVideoUrl } from "@/lib/videoUrl";
import { CLIPPER_CAMPAIGNS_SINCE, clipperCampaign, statsFor, toCard, type CampaignCard } from "./campaigns";
import { campaignImages } from "./campaignImages";
import { askedClips, needsUpload } from "./clipAnalytics";
import { todayStart, weekStart } from "./analytics";
import { audienceLabel, isConnectable, nicheLabel, platformInfo, type PlatformKey } from "@/lib/platforms";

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
  const c = await db.campaign.findFirst({ where: { id: campaignId, guildId: guildId(), ...clipperCampaign } });
  if (!c) throw new UserError("That campaign doesn't exist.");
  if (c.status !== "ACTIVE") throw new UserError(c.status === "PAUSED" ? "This campaign is paused right now." : "This campaign has ended.");
  const now = new Date();
  if (c.startsAt && c.startsAt > now) throw new UserError("This campaign hasn't started yet.");
  if (c.endsAt && c.endsAt < now) throw new UserError("This campaign has ended.");
  return c;
}

/** Accounts one clipper can put in a campaign: the campaign's own limit, or null for no limit. */
export const accountCap = (max: number | null) => (max && max > 0 ? max : null);

/** The viewer's accounts split into usable and not usable for a campaign, plus their application. */
export async function joinState(campaignId: string, userId: string) {
  const c = await db.campaign.findFirst({ where: { id: campaignId, guildId: guildId(), ...clipperCampaign } });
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
    // The reason staff gave when declining an account here; only shown while one is declined.
    declineNote: application?.accounts.some((a) => a.status === "REJECTED") ? application.reviewNote : null,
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
  if (await removalFrom(campaignId, userId)) throw new UserError(REMOVED_MESSAGE);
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
  if (max != null && new Set([...alreadyIn, ...toAdd]).size > max) {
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
    // Removed between the check above and here: the removal stands.
    if (isRemoved(app.reviewedBy)) throw new UserError(REMOVED_MESSAGE);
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
  else accountsApplied(campaignId, userId, toAdd);
  return { autoApproved: auto, added: toAdd.length };
}

// ── Submitting a clip ──────────────────────────────────────────────────────────────────────────────

const PLACEHOLDER_OWNERS = new Set(["instagram_creator", "tiktok_creator", "yt_creator", "youtube_creator", "creator", "unknown"]);

const handleList = (accounts: SocialAccount[]) => accounts.map((a) => "@" + a.handle).join(", ");

/**
 * Platforms where a clip must come from one of the clipper's own accounts. Instagram and TikTok are
 * off for now: their owner lookups failed too often and turned away real clips, so those clips go to
 * staff review unchecked. To turn a platform back on, add it here; its old Instagram check (Apify via
 * findInstagramReelOwner) is in git history.
 */
const OWNER_CHECKED: ReadonlySet<PlatformKey> = new Set(["YOUTUBE_SHORTS"]);

/** A real handle the platform reported, or null for none or a stand-in like "tiktok_creator". */
const realOwner = (meta: VideoMeta) => (meta.ownerHandle && !PLACEHOLDER_OWNERS.has(meta.ownerHandle) ? meta.ownerHandle : null);

/**
 * Which of these accounts posted the video. On checked platforms it throws a clipper-facing reason
 * when it's none of them or when the platform won't say who posted it. Elsewhere it never refuses
 * and never guesses: the clip is linked to one of their accounts only when the platform names it.
 */
function confirmOwner(platform: PlatformKey, meta: VideoMeta, accounts: SocialAccount[], scope: string): SocialAccount | null {
  const owner = realOwner(meta);
  if (!OWNER_CHECKED.has(platform)) return accounts.find((a) => a.handle.toLowerCase() === owner) ?? null;
  if (!owner) {
    throw new UserError("We couldn't confirm which account posted this video, so it wasn't submitted. Check the video is public and try again in a minute.");
  }
  const account = accounts.find(
    (a) => a.handle.toLowerCase() === owner || (a.platform === "YOUTUBE_SHORTS" && Boolean(meta.ownerName) && a.displayName?.trim().toLowerCase() === meta.ownerName!.trim().toLowerCase()),
  );
  if (!account) throw new UserError(`This video is from @${owner}, which isn't ${scope} (${handleList(accounts)}). Only clips posted from your own connected accounts are accepted. If you changed that account's username, update it on your Accounts page first.`);
  return account;
}

/** Links checked at the same time: each one asks the platform who posted the video. */
const CHECKS_AT_ONCE = 5;

export type ClipResult = { url: string; ok: true; shortId: string } | { url: string; ok: false; error: string };

/** Runs `fn` over `items`, `limit` at a time, keeping the results in the items' order. */
async function inBatches<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/**
 * Submits one or many clip links to a campaign. Problems with the campaign itself (ended, not
 * joined) fail the whole paste; problems with one link fail only that link, with its reason, and
 * the rest still go in. Each link is checked exactly as a single submission is.
 */
export async function submitClips(userId: string, campaignId: string, links: string[]): Promise<ClipResult[]> {
  const c = await liveCampaign(campaignId);
  if (await removalFrom(campaignId, userId)) throw new UserError(REMOVED_MESSAGE);
  if (!c.requireAccounts && !(await hasJoined(campaignId, userId))) {
    throw new UserError("Join this campaign before submitting clips to it.");
  }
  const gid = c.guildId;
  // A video pasted twice (even with different tracking bits on the link) is checked once; the
  // repeats are dropped rather than reported, so they don't stay in the box after the first goes in.
  const seen = new Set<string>();
  const items = links
    .map((url) => ({ url, parsed: parseVideoUrl(url) }))
    .filter(({ parsed }) => {
      if (!parsed.ok) return true;
      if (seen.has(parsed.normalizedUrl)) return false;
      seen.add(parsed.normalizedUrl);
      return true;
    });
  const normalized = items.flatMap((x) => (x.parsed.ok ? [x.parsed.normalizedUrl] : []));
  const [mine, total, existing] = await Promise.all([
    db.submission.count({ where: { campaignId, userId, status: { not: "DELETED" } } }),
    c.maxTotalSubmissions ? db.submission.count({ where: { campaignId, status: { not: "DELETED" } } }) : Promise.resolve(0),
    normalized.length ? db.submission.findMany({ where: { campaignId, normalizedUrl: { in: normalized } }, select: { normalizedUrl: true, userId: true } }) : Promise.resolve([]),
  ]);
  const taken = new Map(existing.map((s) => [s.normalizedUrl, s.userId]));
  // Slots are claimed before a link's checks start and given back if it fails, so a paste can't go
  // past the campaign's clip limits while several links are being checked at once.
  let used = mine;
  let usedTotal = total;

  // Only the clipper's own verified accounts count: in a campaign that approves accounts, the ones
  // approved in it; otherwise any of theirs on this platform. Looked up once per platform.
  const accountsFor = new Map<PlatformKey, Promise<SocialAccount[]>>();
  const accountsOn = (platform: PlatformKey) => {
    let found = accountsFor.get(platform);
    if (!found) {
      const own = { userId, guildId: gid, status: "VERIFIED" as const, platform };
      found = c.requireAccounts
        ? db.campaignApplicationAccount
            .findMany({ where: { status: "APPROVED", application: { campaignId, userId }, account: own }, select: { account: true } })
            .then((rows) => rows.map((a) => a.account))
        : db.socialAccount.findMany({ where: own });
      accountsFor.set(platform, found);
    }
    return found;
  };
  const scope = c.requireAccounts ? "one of your approved accounts in this campaign" : "one of your connected accounts";

  // A created clip also carries its row id, for the Discord log.
  type Outcome = { url: string; ok: false; error: string } | { url: string; ok: true; shortId: string; id: string };

  async function one({ url, parsed }: (typeof items)[number]): Promise<Outcome> {
    if (!parsed.ok) return { url, ok: false, error: parsed.error };
    if (c.platforms.length && !c.platforms.includes(parsed.platform)) {
      return { url, ok: false, error: `This campaign takes ${c.platforms.map((p) => platformInfo[p as PlatformKey].short).join(", ")} clips only.` };
    }
    const short = platformInfo[parsed.platform].short;
    if (!isConnectable(parsed.platform)) {
      return { url, ok: false, error: `Clips have to be posted from an account connected to your dashboard, and ${short} accounts can't be connected yet.` };
    }
    const owner = taken.get(parsed.normalizedUrl);
    if (owner) return { url, ok: false, error: owner === userId ? "You've already submitted this video." : "This video was already submitted by someone else." };
    if (c.maxSubmissionsPerUser && used >= c.maxSubmissionsPerUser) return { url, ok: false, error: `You've reached this campaign's limit of ${c.maxSubmissionsPerUser} clips.` };
    if (c.maxTotalSubmissions && usedTotal >= c.maxTotalSubmissions) return { url, ok: false, error: "This campaign isn't taking new clips anymore." };
    used++;
    usedTotal++;
    try {
      const accounts = await accountsOn(parsed.platform);
      if (!accounts.length) {
        throw new UserError(
          c.requireAccounts
            ? `You need an approved ${short} account in this campaign before submitting. Join the campaign with one first.`
            : `Connect and verify your ${short} account on your dashboard first. Only clips posted from your own connected accounts are accepted.`,
        );
      }
      const meta = await videoMeta(parsed.platform, parsed.url);
      const account = confirmOwner(parsed.platform, meta, accounts, scope);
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
            thumbnailUrl: meta.thumbnailUrl,
            // Who the platform says posted it; empty until a view sync reads it when it won't say.
            creatorHandle: realOwner(meta) ?? account?.handle.toLowerCase() ?? null,
            status: "PENDING",
          },
        });
        await tx.member.updateMany({ where: { guildId: gid, userId }, data: { totalSubmissions: { increment: 1 } } });
        return s;
      });
      return { url, ok: true, shortId: created.shortId, id: created.id };
    } catch (e) {
      used--;
      usedTotal--;
      if (e instanceof UserError) return { url, ok: false, error: e.message };
      // Someone submitted the same video a moment ago.
      if ((e as { code?: string })?.code === "P2002") return { url, ok: false, error: "This video was already submitted." };
      await reportError("Submitting a clip", e, userId);
      return { url, ok: false, error: SORRY };
    }
  }

  const results = await inBatches(items, CHECKS_AT_ONCE, one);
  const ids = results.flatMap((r) => (r.ok ? [r.id] : []));
  if (ids.length) clipsSubmitted(ids);
  return results.map((r): ClipResult => (r.ok ? { url: r.url, ok: true, shortId: r.shortId } : r));
}

/** One link, for callers that want a thrown error rather than a result list. */
// ── Dashboard data ─────────────────────────────────────────────────────────────────────────────────

/** Payouts a clipper sees: ones for campaigns they can see, or campaign-less ones made since the cutoff. */
const clipperPayout = {
  OR: [{ campaign: clipperCampaign }, { campaignId: null, createdAt: { gte: CLIPPER_CAMPAIGNS_SINCE } }],
} satisfies Prisma.PayoutWhereInput;

/**
 * Estimated earnings for approved clips, worked out the way the bot pays (payoutService):
 * each clip's views are dropped below the per-clip minimum and capped at the per-clip cap, then the
 * clipper's total is checked against the per-clipper minimum and cap, times the CPM, plus the bonus.
 * With `since`, the per-clipper rules are skipped: they apply to the whole campaign, not a window.
 */
export async function earningsByCampaign(userId: string, since?: Date) {
  const subs = await db.submission.findMany({
    where: { userId, guildId: guildId(), status: "APPROVED", campaign: clipperCampaign, ...(since ? { createdAt: { gte: since } } : {}) },
    select: { campaignId: true, viewsCount: true },
  });
  if (!subs.length) return [];
  const campaigns = await db.campaign.findMany({ where: { id: { in: [...new Set(subs.map((s) => s.campaignId))] } } });
  const byId = new Map(campaigns.map((c) => [c.id, { c, views: 0, paidViews: 0, clips: 0 }]));
  for (const s of subs) {
    const row = byId.get(s.campaignId)!;
    const minClip = row.c.minViewsPerVideo ?? 0;
    const maxClip = row.c.maxViewsPerVideo ?? 0;
    let paid = s.viewsCount ?? 0;
    if (minClip > 0 && paid < minClip) paid = 0;
    if (maxClip > 0 && paid > maxClip) paid = maxClip;
    row.views += s.viewsCount ?? 0;
    row.paidViews += paid;
    row.clips += 1;
  }
  return [...byId.values()].map(({ c, views, paidViews, clips }) => {
    let effective = paidViews;
    if (!since) {
      const minCreator = c.minViewsPerCreator ?? 0;
      const maxCreator = c.maxViewsPerCreator ?? 0;
      if (minCreator > 0 && effective < minCreator) effective = 0;
      if (maxCreator > 0 && effective > maxCreator) effective = maxCreator;
    }
    const est = (effective / 1000) * Number(c.cpmRate ?? 0) + clips * Number(c.payPerApproved ?? 0);
    return { campaignId: c.id, campaign: c.name, currency: c.currency, views, clips, estimated: est, analyticsRequired: c.analyticsRequired };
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
    db.submission.groupBy({ by: ["status"], where: { userId, guildId: gid, status: { not: "DELETED" }, campaign: clipperCampaign }, _count: { _all: true }, _sum: { viewsCount: true } }),
    db.socialAccount.findMany({ where: { userId, guildId: gid, status: { not: "DISCONNECTED" } }, select: { status: true, followers: true, platform: true } }),
    db.payout.groupBy({ by: ["status"], where: { userId, guildId: gid, ...clipperPayout }, _sum: { amount: true } }),
    earningsByCampaign(userId),
    earningsByCampaign(userId, weekStart()),
    earningsByCampaign(userId, todayStart()),
    db.member.findUnique({ where: { guildId_userId: { guildId: gid, userId } }, select: { createdAt: true, level: true, totalXp: true } }),
    db.campaignApplication.findMany({ where: { userId, guildId: gid, campaign: clipperCampaign }, select: { campaignId: true } }),
    db.submission.groupBy({ by: ["campaignId"], where: { userId, guildId: gid, status: { not: "DELETED" }, campaign: clipperCampaign } }),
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
  // Earnings in campaigns that ask for analytics wait until every approved clip there that pays has
  // approved analytics. Clips under the minimum views are asked too but hold nothing.
  const askingAnalytics = earnings.filter((e) => e.analyticsRequired).map((e) => e.campaignId);
  const asked = askingAnalytics.length ? await askedClips(userId, askingAnalytics) : [];
  const waitingIds = new Set(asked.filter((c) => c.pays && c.analytics?.status !== "APPROVED").map((c) => c.campaignId));
  const waiting = earnings.filter((e) => waitingIds.has(e.campaignId));
  const onHold = sumEstimated(waiting);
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
    /** Estimated earnings not yet covered by a completed or scheduled payout, leaving out earnings on hold. */
    unpaid: Math.max(0, estimated - onHold - paid - owed),
    /** Earnings waiting on analytics uploads or their review, and the campaigns they're in. */
    onHold,
    waitingOnAnalytics: waiting.map((e) => ({ campaignId: e.campaignId, campaign: e.campaign, estimated: e.estimated })),
    /** Clips whose analytics the clipper still has to upload (none sent yet, or sent back). */
    analyticsToUpload: asked.filter(needsUpload).length,
    earnings,
  };
}

/** Deduplicated per request: the top bar and the page both read it. */
export const dashboard = cache(loadDashboard);
export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;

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
    campaign: clipperCampaign,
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

/** The smallest balance a clipper can ask to be paid out. */
export const MIN_PAYOUT_REQUEST = 5;
const REQUEST_NOTE = "Requested by the clipper on the website";

/** Whether the clipper can ask to be paid now, and where their last payout went. */
export async function payoutRequestState(userId: string) {
  const [d, waiting, last] = await Promise.all([
    dashboard(userId),
    db.payout.findFirst({ where: { userId, guildId: guildId(), status: "PENDING", note: REQUEST_NOTE }, select: { amount: true, createdAt: true } }),
    db.payout.findFirst({ where: { userId, guildId: guildId(), paymentMethod: { not: null } }, orderBy: { createdAt: "desc" }, select: { paymentMethod: true } }),
  ]);
  return { unpaid: d.unpaid, waiting: waiting ? { amount: Number(waiting.amount), at: waiting.createdAt } : null, lastMethod: last?.paymentMethod ?? "" };
}

/**
 * Asks the team to pay out the clipper's unpaid balance: a pending payout for the full amount, which
 * the admins see on their Payouts page (and in a Discord DM). One request waits at a time.
 */
export async function requestPayout(userId: string, paymentMethod: string) {
  const method = paymentMethod.trim().slice(0, 200);
  if (method.length < 3) throw new UserError("Say where to send the money, for example your PayPal email or UPI ID.");
  const state = await payoutRequestState(userId);
  if (state.waiting) throw new UserError("You already have a payout request waiting. The team will process it soon.");
  if (state.unpaid < MIN_PAYOUT_REQUEST) throw new UserError(`You can request a payout once you have at least $${MIN_PAYOUT_REQUEST} unpaid.`);
  // Two requests sent at the same moment both pass the check above. The lock makes them take turns for this
  // clipper, and the second one finds the first's row, so one balance can never be asked for twice.
  const p = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payout-request:${userId}`}, 0))`;
    const already = await tx.payout.findFirst({ where: { userId, guildId: guildId(), status: "PENDING", note: REQUEST_NOTE }, select: { id: true } });
    if (already) throw new UserError("You already have a payout request waiting. The team will process it soon.");
    return tx.payout.create({
      data: { guildId: guildId(), userId, amount: state.unpaid.toFixed(2), currency: "USD", paymentMethod: method, note: REQUEST_NOTE, status: "PENDING" },
    });
  });
  payoutRequested(p.id);
  return Number(p.amount);
}

export async function myPayouts(userId: string) {
  return db.payout.findMany({
    where: { userId, guildId: guildId(), ...clipperPayout },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { campaign: { select: { name: true } } },
  });
}

export type MyCampaign = CampaignCard & {
  application: "PENDING" | "APPROVED" | "REJECTED" | null;
  /** Staff took them out of it; their clips and earnings stay. */
  removed: boolean;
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
    db.campaignApplication.findMany({ where: { userId, guildId: gid, campaign: clipperCampaign }, select: { campaignId: true, status: true, reviewedBy: true, accounts: { select: { status: true } } } }),
    db.submission.groupBy({ by: ["campaignId", "status"], where: { userId, guildId: gid, status: { not: "DELETED" }, campaign: clipperCampaign }, _count: { _all: true }, _sum: { viewsCount: true } }),
  ]);
  const ids = [...new Set([...apps.map((a) => a.campaignId), ...subs.map((s) => s.campaignId)])];
  if (!ids.length) return [];
  const campaigns = await db.campaign.findMany({ where: { id: { in: ids }, ...clipperCampaign }, orderBy: { createdAt: "desc" } });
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
        removed: isRemoved(app?.reviewedBy),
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
    db.campaign.findFirst({ where: { id: campaignId, guildId: gid, ...clipperCampaign }, select: { cpmRate: true, payPerApproved: true } }),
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
      select: { id: true, shortId: true, platform: true, originalUrl: true, viewsCount: true, uncountedViews: true, likesCount: true, status: true, createdAt: true, reviewNote: true },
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
        reviewNote: true,
        reviewedBy: true,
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
    removed: isRemoved(application?.reviewedBy),
    declineNote: application?.accounts.some((a) => a.status === "REJECTED") ? application.reviewNote : null,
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
 * already sent to it (clips sent through the bot before applications existed). Pending is not joined,
 * and neither is anyone staff removed, whatever they sent before.
 */
async function isJoined(campaignId: string, userId: string) {
  const [application, clip] = await Promise.all([
    db.campaignApplication.findUnique({
      where: { campaignId_userId: { campaignId, userId } },
      select: { status: true, reviewedBy: true, accounts: { where: { status: "APPROVED" }, select: { id: true }, take: 1 } },
    }),
    db.submission.findFirst({ where: { campaignId, userId, guildId: guildId(), status: { not: "DELETED" } }, select: { id: true } }),
  ]);
  if (isRemoved(application?.reviewedBy)) return false;
  return application?.status === "APPROVED" || (application?.accounts.length ?? 0) > 0 || clip != null;
}
export const hasJoined = cache(isJoined);

/** Live campaigns the viewer has joined, for the submit form on My clips. */
/** A live campaign the clipper can send clips to, with what the submit form shows for it. */
export type SubmitTarget = {
  id: string;
  name: string;
  brandName: string | null;
  /** Empty means every platform. */
  platforms: PlatformKey[];
  requireAccounts: boolean;
  cpm: number;
  payPerApproved: number;
  currency: string;
  minViews: number;
  /** The clipper's verified accounts that count here: approved ones when the campaign approves accounts. */
  accounts: { id: string; platform: PlatformKey; handle: string }[];
};

/**
 * Live campaigns the clipper can submit to (joined, or with clips in already), newest first, or just
 * the one asked for. Each carries the accounts clips are accepted from, by the same rule submitClips uses.
 */
export async function submitTargets(userId: string, campaignId?: string): Promise<SubmitTarget[]> {
  const now = new Date();
  const gid = guildId();
  const [campaigns, verified] = await Promise.all([
    db.campaign.findMany({
      where: {
        guildId: gid,
        status: "ACTIVE",
        ...clipperCampaign,
        ...(campaignId ? { id: campaignId } : {}),
        applications: { none: { userId, ...removedApplication } },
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
      select: {
        id: true, name: true, brandName: true, platforms: true, requireAccounts: true, cpmRate: true, payPerApproved: true, currency: true, minViewsPerVideo: true,
        applications: { where: { userId }, select: { accounts: { where: { status: "APPROVED" }, select: { accountId: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.socialAccount.findMany({ where: { guildId: gid, userId, status: "VERIFIED" }, select: { id: true, platform: true, handle: true }, orderBy: { followers: { sort: "desc", nulls: "last" } } }),
  ]);
  return campaigns.map((c) => {
    const platforms = c.platforms as PlatformKey[];
    const approved = new Set(c.applications.flatMap((a) => a.accounts.map((x) => x.accountId)));
    const accounts = verified
      .filter((a) => (!c.requireAccounts || approved.has(a.id)) && (!platforms.length || platforms.includes(a.platform as PlatformKey)))
      .map((a) => ({ id: a.id, platform: a.platform as PlatformKey, handle: a.handle }));
    return {
      id: c.id,
      name: c.name,
      brandName: c.brandName,
      platforms,
      requireAccounts: c.requireAccounts,
      cpm: Number(c.cpmRate ?? 0),
      payPerApproved: Number(c.payPerApproved ?? 0),
      currency: c.currency,
      minViews: c.minViewsPerVideo ?? 0,
      accounts,
    };
  });
}
