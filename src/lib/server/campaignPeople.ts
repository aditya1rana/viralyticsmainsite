import "server-only";
import type { ApplicationStatus, Platform } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { ineligibleReason } from "./clipper";
import { grantCampaignRole, isRemoved, removedBy, reviewerId, revokeCampaignRole } from "./membership";
import { platformInfo, type PlatformKey } from "@/lib/platforms";

/** People per page of a campaign's list. */
const PAGE = 40;

export const PEOPLE_FILTERS = { all: "Everyone", in: "In", waiting: "Waiting", declined: "Declined", removed: "Removed" } as const;
export const PEOPLE_SORTS = { joined: "Newest first", views: "Most views", clips: "Most clips", name: "Name" } as const;
export type PeopleFilter = keyof typeof PEOPLE_FILTERS;
export type PeopleSort = keyof typeof PEOPLE_SORTS;

/** Where someone stands in a campaign. "In" covers people who never applied but have clips in it. */
export type PersonState = "in" | "waiting" | "declined" | "removed";

export type PersonAccount = {
  /** The account's place in this campaign, which reviews act on. */
  linkId: string;
  platform: PlatformKey;
  handle: string;
  profileUrl: string;
  followers: number | null;
  niche: string | null;
  audience: string | null;
  status: ApplicationStatus;
  added: Date;
  /** Why the campaign's rules or the connection don't fit this account, if they don't. */
  problem: string | null;
};

export type CampaignPerson = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  leftServer: boolean;
  state: PersonState;
  /** When they joined or applied; their first clip for people without an application. */
  since: Date;
  /** Without an application they came in by sending clips, through the bot or added by staff. */
  applied: boolean;
  accounts: PersonAccount[];
  /** Their other verified accounts, which aren't in this campaign. */
  others: { id: string; platform: PlatformKey; handle: string; profileUrl: string; followers: number | null; fits: boolean; problem: string | null }[];
  /** The reason staff gave with a decline or removal, and who decided last. */
  note: string | null;
  reviewer: string | null;
  reviewedAt: Date | null;
  clips: number;
  approved: number;
  pending: number;
  rejected: number;
  views: number;
  approvedViews: number;
  estimated: number;
  paid: number;
};

const accountProblem = (campaign: Parameters<typeof ineligibleReason>[0], account: Parameters<typeof ineligibleReason>[1]) =>
  account.status === "DISCONNECTED" ? "Disconnected by the clipper or staff" : ineligibleReason(campaign, account);

/**
 * Everyone in a campaign or who has been: joined, applied, declined, removed, or with clips in it. Each comes
 * with their accounts, clips and earnings here. The counts cover the whole campaign, whatever the filter.
 */
export async function campaignPeople(campaignId: string, opts: { filter?: string; sort?: string; q?: string; page?: number; take?: number } = {}) {
  const gid = guildId();
  const user = { select: { id: true, username: true, globalName: true, avatarUrl: true } } as const;
  const campaign = await db.campaign.findFirst({ where: { id: campaignId, guildId: gid } });
  if (!campaign) return null;
  const [applications, groups, paid] = await Promise.all([
    db.campaignApplication.findMany({
      where: { campaignId },
      include: { user, accounts: { orderBy: { createdAt: "asc" }, include: { account: true } } },
    }),
    db.submission.groupBy({
      by: ["userId", "status"],
      where: { campaignId, status: { not: "DELETED" } },
      _count: { _all: true },
      _sum: { viewsCount: true },
      _min: { createdAt: true },
    }),
    db.payout.groupBy({ by: ["userId"], where: { campaignId, status: "COMPLETED" }, _sum: { amount: true } }),
  ]);

  const known = new Set(applications.map((a) => a.userId));
  const posters = [...new Set(groups.map((g) => g.userId))].filter((id) => !known.has(id));
  const posterUsers = posters.length ? await db.user.findMany({ where: { id: { in: posters } }, ...user }) : [];

  const cpm = Number(campaign.cpmRate ?? 0);
  const bonus = Number(campaign.payPerApproved ?? 0);
  const byUser = new Map<string, typeof groups>();
  for (const g of groups) byUser.set(g.userId, [...(byUser.get(g.userId) ?? []), g]);
  const paidTo = new Map(paid.map((p) => [p.userId, Number(p._sum.amount ?? 0)]));

  const numbers = (userId: string) => {
    const rows = byUser.get(userId) ?? [];
    const n = (...st: string[]) => rows.filter((r) => st.includes(r.status)).reduce((t, r) => t + r._count._all, 0);
    const approved = n("APPROVED");
    const approvedViews = rows.find((r) => r.status === "APPROVED")?._sum.viewsCount ?? 0;
    return {
      clips: rows.reduce((t, r) => t + r._count._all, 0),
      approved,
      pending: n("PENDING", "FLAGGED"),
      rejected: n("REJECTED"),
      views: rows.reduce((t, r) => t + (r._sum.viewsCount ?? 0), 0),
      approvedViews,
      estimated: (approvedViews / 1000) * cpm + approved * bonus,
      paid: paidTo.get(userId) ?? 0,
    };
  };

  type Base = Omit<CampaignPerson, "leftServer" | "others" | "reviewer"> & { reviewerId: string | null };
  const everyone: Base[] = [
    ...applications.map((a): Base => {
      const has = (s: ApplicationStatus) => a.accounts.some((x) => x.status === s);
      const state: PersonState = isRemoved(a.reviewedBy)
        ? "removed"
        : a.status === "APPROVED" || has("APPROVED")
          ? "in"
          : a.status === "PENDING" || has("PENDING")
            ? "waiting"
            : "declined";
      return {
        id: a.userId,
        name: a.user.globalName || a.user.username,
        username: a.user.username,
        avatarUrl: a.user.avatarUrl,
        state,
        since: a.createdAt,
        applied: true,
        accounts: a.accounts.map((x) => ({
          linkId: x.id,
          platform: x.account.platform as PlatformKey,
          handle: x.account.handle,
          profileUrl: x.account.profileUrl,
          followers: x.account.followers,
          niche: x.account.niche,
          audience: x.account.audience,
          status: x.status,
          added: x.createdAt,
          problem: accountProblem(campaign, x.account),
        })),
        note: state === "removed" || has("REJECTED") || a.status === "REJECTED" ? a.reviewNote : null,
        reviewerId: reviewerId(a.reviewedBy),
        reviewedAt: a.reviewedAt,
        ...numbers(a.userId),
      };
    }),
    ...posterUsers.map((u): Base => {
      const first = (byUser.get(u.id) ?? []).map((r) => r._min.createdAt?.getTime() ?? Infinity);
      return {
        id: u.id,
        name: u.globalName || u.username,
        username: u.username,
        avatarUrl: u.avatarUrl,
        state: "in",
        since: new Date(Math.min(...first)),
        applied: false,
        accounts: [],
        note: null,
        reviewerId: null,
        reviewedAt: null,
        ...numbers(u.id),
      };
    }),
  ];

  // Someone in the campaign with another account still to review also counts as waiting.
  const waiting = (p: Base) => p.state === "waiting" || (p.state === "in" && p.accounts.some((a) => a.status === "PENDING"));
  const inFilter = (p: Base, f: PeopleFilter) => f === "all" || (f === "waiting" ? waiting(p) : p.state === f);
  const filters = Object.keys(PEOPLE_FILTERS) as PeopleFilter[];
  const counts = Object.fromEntries(filters.map((f) => [f, everyone.filter((p) => inFilter(p, f)).length])) as Record<PeopleFilter, number>;

  const filter: PeopleFilter = filters.includes(opts.filter as PeopleFilter) ? (opts.filter as PeopleFilter) : "all";
  const sort: PeopleSort = opts.sort && opts.sort in PEOPLE_SORTS ? (opts.sort as PeopleSort) : "joined";
  const q = opts.q?.trim().toLowerCase().replace(/^@/, "") ?? "";
  const newest = (a: Base, b: Base) => b.since.getTime() - a.since.getTime();
  const order: Record<PeopleSort, (a: Base, b: Base) => number> = {
    joined: newest,
    views: (a, b) => b.approvedViews - a.approvedViews || newest(a, b),
    clips: (a, b) => b.clips - a.clips || newest(a, b),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  const found = everyone
    .filter((p) => inFilter(p, filter) && (!q || p.id === q || [p.name, p.username, ...p.accounts.map((a) => a.handle)].some((t) => t.toLowerCase().includes(q))))
    .sort(order[sort]);

  const take = opts.take ?? PAGE;
  const pages = Math.max(1, Math.ceil(found.length / take));
  const page = Math.min(pages, Math.max(1, Math.floor(opts.page ?? 1)));
  const shown = found.slice((page - 1) * take, page * take);

  // What only the people on this page need: their other accounts, server status, and who reviewed them.
  const ids = shown.map((p) => p.id);
  const reviewers = [...new Set(shown.flatMap((p) => (p.reviewerId ? [p.reviewerId] : [])))];
  const [accounts, left, staff] = await Promise.all([
    ids.length ? db.socialAccount.findMany({ where: { guildId: gid, userId: { in: ids }, status: "VERIFIED" }, orderBy: [{ followers: { sort: "desc", nulls: "last" } }] }) : [],
    ids.length ? db.member.findMany({ where: { guildId: gid, userId: { in: ids }, hasLeft: true }, select: { userId: true } }) : [],
    reviewers.length ? db.user.findMany({ where: { id: { in: reviewers } }, select: { id: true, username: true, globalName: true } }) : [],
  ]);
  const gone = new Set(left.map((m) => m.userId));
  const staffName = new Map(staff.map((s) => [s.id, s.globalName || s.username]));

  const rows = shown.map(({ reviewerId: by, ...p }): CampaignPerson => {
    const linked = new Set(p.accounts.map((a) => `${a.platform}:${a.handle}`));
    return {
      ...p,
      leftServer: gone.has(p.id),
      reviewer: by ? (staffName.get(by) ?? "staff") : null,
      others: accounts
        .filter((a) => a.userId === p.id && !linked.has(`${a.platform}:${a.handle}`))
        .map((a) => ({
          id: a.id,
          platform: a.platform as PlatformKey,
          handle: a.handle,
          profileUrl: a.profileUrl,
          followers: a.followers,
          fits: onPlatform(campaign, a.platform),
          problem: ineligibleReason(campaign, a),
        })),
    };
  });
  return { rows, counts, total: found.length, page, pages, filter, sort, requireAccounts: campaign.requireAccounts, manual: campaign.applicationMode === "MANUAL" };
}

export type CampaignPeople = NonNullable<Awaited<ReturnType<typeof campaignPeople>>>;

const onPlatform = (c: { platforms: Platform[] }, platform: Platform) => !c.platforms.length || c.platforms.includes(platform);

const ownCampaign = async (id: string) => {
  const c = await db.campaign.findFirst({ where: { id, guildId: guildId() }, select: { id: true, name: true, guildId: true, roleId: true, requireAccounts: true, platforms: true } });
  if (!c) throw new UserError("That campaign no longer exists.");
  return c;
};

/**
 * Takes someone out of a campaign: every account they have in it is declined, they lose its content and its
 * Discord role, and they can't join or send clips again until staff let them back in. Their clips, views,
 * earnings and payouts stay as they are. `note` is the reason they see.
 */
export async function removeFromCampaign(campaignId: string, userId: string, adminId: string, note: string) {
  const c = await ownCampaign(campaignId);
  const now = new Date();
  await db.$transaction(async (tx) => {
    const app = await tx.campaignApplication.findUnique({ where: { campaignId_userId: { campaignId, userId } }, select: { id: true, reviewedBy: true } });
    if (isRemoved(app?.reviewedBy)) throw new UserError("They're already removed from this campaign.");
    if (!app && !(await tx.submission.findFirst({ where: { campaignId, userId }, select: { id: true } }))) throw new UserError("They aren't in this campaign.");
    const removal = { status: "REJECTED" as const, reviewedBy: removedBy(adminId), reviewedAt: now, reviewNote: note || null };
    const saved = await tx.campaignApplication.upsert({
      where: { campaignId_userId: { campaignId, userId } },
      update: removal,
      create: { guildId: c.guildId, campaignId, userId, ...removal },
      select: { id: true },
    });
    // Stamped with the removal's own time, so letting them back in restores these and not accounts declined before.
    await tx.campaignApplicationAccount.updateMany({ where: { applicationId: saved.id, status: { not: "REJECTED" } }, data: { status: "REJECTED", updatedAt: now } });
  });
  await revokeCampaignRole(userId, c.roleId);
  return c;
}

/**
 * Undoes a removal. The accounts it took out are approved again; ones declined before it stay declined.
 * With no account to put back in a campaign that needs them, they're free to join again themselves.
 */
export async function letBackIn(campaignId: string, userId: string, adminId: string) {
  const c = await ownCampaign(campaignId);
  const now = new Date();
  const back = await db.$transaction(async (tx) => {
    const app = await tx.campaignApplication.findUnique({
      where: { campaignId_userId: { campaignId, userId } },
      select: { id: true, reviewedBy: true, reviewedAt: true, accounts: { select: { id: true, updatedAt: true } } },
    });
    if (!app || !isRemoved(app.reviewedBy)) throw new UserError("They aren't removed from this campaign.");
    const since = app.reviewedAt?.getTime() ?? 0;
    const taken = app.accounts.filter((a) => a.updatedAt.getTime() >= since).map((a) => a.id);
    if (c.requireAccounts && !app.accounts.length) {
      await tx.campaignApplication.delete({ where: { id: app.id } });
      return { in: false };
    }
    const isIn = taken.length > 0 || !c.requireAccounts;
    if (taken.length) await tx.campaignApplicationAccount.updateMany({ where: { id: { in: taken } }, data: { status: "APPROVED" } });
    await tx.campaignApplication.update({ where: { id: app.id }, data: { status: isIn ? "APPROVED" : "REJECTED", reviewedBy: adminId, reviewedAt: now, reviewNote: null } });
    return { in: isIn };
  });
  if (back.in) await grantCampaignRole(userId, c.roleId, "Let back into campaign on viralytics.online");
  return { campaign: c, ...back };
}

/** Puts one of a clipper's verified accounts into a campaign, approved. Staff can go past its follower, niche and account-count rules. */
export async function addAccountToCampaign(campaignId: string, accountId: string, adminId: string) {
  const c = await ownCampaign(campaignId);
  if (!c.requireAccounts) throw new UserError("This campaign doesn't use accounts, so there's nothing to add.");
  const account = await db.socialAccount.findFirst({ where: { id: accountId, guildId: c.guildId, status: "VERIFIED" } });
  if (!account) throw new UserError("That account isn't connected and verified anymore.");
  if (!onPlatform(c, account.platform)) throw new UserError(`This campaign doesn't take ${platformInfo[account.platform as PlatformKey].short} clips.`);
  const { userId } = account;
  const reviewed = { status: "APPROVED" as const, reviewedBy: adminId, reviewedAt: new Date() };
  await db.$transaction(async (tx) => {
    const before = await tx.campaignApplication.findUnique({ where: { campaignId_userId: { campaignId, userId } }, select: { reviewedBy: true } });
    if (isRemoved(before?.reviewedBy)) throw new UserError("They're removed from this campaign. Let them back in first.");
    const app = await tx.campaignApplication.upsert({
      where: { campaignId_userId: { campaignId, userId } },
      update: reviewed,
      create: { guildId: c.guildId, campaignId, userId, ...reviewed },
      select: { id: true },
    });
    await tx.campaignApplicationAccount.upsert({
      where: { applicationId_accountId: { applicationId: app.id, accountId } },
      update: { status: "APPROVED" },
      create: { applicationId: app.id, accountId, status: "APPROVED" },
    });
  });
  await grantCampaignRole(userId, c.roleId);
  return { campaign: c, account };
}
