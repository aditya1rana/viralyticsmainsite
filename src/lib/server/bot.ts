import "server-only";
import type { AuditAction, Prisma, TicketStatus, VerificationStatus } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { memberFlow } from "./analytics";

// Discord-side data the bot writes: members, invites, tickets, moderation, the audit log, promo
// offers, servers and the bot's own settings. The site reads it from the same database the bot uses.

export const BOT_PAGE = 50;
const DAY = 86_400_000;

const userBrief = { select: { id: true, username: true, globalName: true, avatarUrl: true } } as const;

/** Everything the Discord half of the admin overview shows, in one round of queries. */
export async function discordOverview() {
  const gid = guildId();
  const week = new Date(Date.now() - 7 * DAY);
  const [active, left, joinedWeek, leftWeek, verification, invites, topInviters, tickets, ticketCats, openCases, recentJoins, flow, levels] = await Promise.all([
    db.member.count({ where: { guildId: gid, hasLeft: false } }),
    db.member.count({ where: { guildId: gid, hasLeft: true } }),
    db.member.count({ where: { guildId: gid, createdAt: { gte: week } } }),
    db.member.count({ where: { guildId: gid, hasLeft: true, leftAt: { gte: week } } }),
    db.member.groupBy({ by: ["verificationStatus"], where: { guildId: gid, hasLeft: false }, _count: { _all: true } }),
    db.invite.groupBy({ by: ["status"], where: { guildId: gid }, _count: { _all: true } }),
    // Every member with any invites: valid is computed, so the ranking happens below.
    db.member.findMany({
      where: { guildId: gid, OR: [{ totalInvites: { gt: 0 } }, { bonusInvites: { gt: 0 } }] },
      select: { totalInvites: true, bonusInvites: true, fakeInvites: true, leftInvites: true, hasLeft: true, createdAt: true, user: userBrief },
    }),
    db.ticket.groupBy({ by: ["status"], where: { guildId: gid }, _count: { _all: true } }),
    db.ticket.groupBy({ by: ["category"], where: { guildId: gid }, _count: { _all: true } }),
    db.modCase.count({ where: { guildId: gid, isActive: true } }),
    db.member.findMany({ where: { guildId: gid }, orderBy: { createdAt: "desc" }, take: 8, select: { createdAt: true, hasLeft: true, user: userBrief } }),
    memberFlow(90),
    db.member.aggregate({ where: { guildId: gid, hasLeft: false }, _avg: { level: true }, _max: { level: true }, _sum: { messageCount: true } }),
  ]);
  const v = (s: VerificationStatus) => verification.find((r) => r.verificationStatus === s)?._count._all ?? 0;
  const t = (...s: TicketStatus[]) => tickets.filter((r) => s.includes(r.status)).reduce((n, r) => n + r._count._all, 0);
  return {
    active,
    left,
    joinedWeek,
    leftWeek,
    verified: v("VERIFIED"),
    unverified: v("UNVERIFIED") + v("PENDING"),
    denied: v("DENIED") + v("SUSPENDED"),
    invites: {
      valid: invites.find((i) => i.status === "VALID")?._count._all ?? 0,
      left: invites.find((i) => i.status === "LEFT")?._count._all ?? 0,
      fake: (invites.find((i) => i.status === "FAKE")?._count._all ?? 0) + (invites.find((i) => i.status === "REVOKED")?._count._all ?? 0),
    },
    /** Ranked like the bot's invite leaderboard: valid (total + bonus - left - fake), then total. */
    topInviters: topInviters
      .map((m) => ({ ...m, valid: m.totalInvites + m.bonusInvites - m.leftInvites - m.fakeInvites }))
      .sort((a, b) => b.valid - a.valid || b.totalInvites - a.totalInvites)
      .slice(0, 8),
    ticketsOpen: t("OPEN", "IN_PROGRESS", "AWAITING_RESPONSE", "ON_HOLD"),
    ticketsClosed: t("RESOLVED", "CLOSED"),
    ticketCats: ticketCats.map((c) => ({ category: c.category, n: c._count._all })).sort((a, b) => b.n - a.n),
    openCases,
    recentJoins,
    /** Member count at the end of each day, 90 days. */
    memberCount: flow.count,
    joins: flow.joins.slice(-30),
    leaves: flow.leaves.slice(-30),
    avgLevel: levels._avg.level ?? 0,
    maxLevel: levels._max.level ?? 0,
    messages: levels._sum.messageCount ?? 0,
  };
}

// ── Members ─────────────────────────────────────────────────────────────────────────────────────────

export const MEMBER_SORTS = {
  joined: { createdAt: "desc" },
  xp: { totalXp: "desc" },
  invites: { totalInvites: "desc" },
  messages: { messageCount: "desc" },
  clips: { totalSubmissions: "desc" },
} as const satisfies Record<string, Prisma.MemberOrderByWithRelationInput>;

export async function botMembers(opts: { q?: string; status?: string; sort?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.MemberWhereInput = {
    guildId: guildId(),
    ...(opts.status === "LEFT" ? { hasLeft: true } : { hasLeft: false }),
    ...(opts.status && opts.status !== "LEFT" && opts.status !== "ALL" ? { verificationStatus: opts.status as VerificationStatus } : {}),
    ...(opts.q
      ? { OR: [{ userId: opts.q.trim() }, { user: { username: { contains: opts.q.trim(), mode: "insensitive" } } }, { user: { globalName: { contains: opts.q.trim(), mode: "insensitive" } } }] }
      : {}),
  };
  const orderBy = MEMBER_SORTS[(opts.sort ?? "joined") as keyof typeof MEMBER_SORTS] ?? MEMBER_SORTS.joined;
  const [rows, total] = await Promise.all([
    db.member.findMany({ where, orderBy, skip: (page - 1) * BOT_PAGE, take: BOT_PAGE, include: { user: { select: { id: true, username: true, globalName: true, avatarUrl: true, accountCreatedAt: true } } } }),
    db.member.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / BOT_PAGE)) };
}

// ── Tickets and moderation ──────────────────────────────────────────────────────────────────────────

const OPEN_TICKETS: TicketStatus[] = ["OPEN", "IN_PROGRESS", "AWAITING_RESPONSE", "ON_HOLD"];

export async function botTickets(opts: { status?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.TicketWhereInput = {
    guildId: guildId(),
    ...(opts.status === "OPEN" ? { status: { in: OPEN_TICKETS } } : opts.status === "CLOSED" ? { status: { in: ["RESOLVED", "CLOSED"] } } : {}),
  };
  const [rows, total] = await Promise.all([
    db.ticket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * BOT_PAGE,
      take: BOT_PAGE,
      include: { openedBy: userBrief, claimedBy: userBrief, _count: { select: { messages: true } } },
    }),
    db.ticket.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / BOT_PAGE)) };
}

export async function botModCases(page = 1) {
  const where = { guildId: guildId() };
  const [rows, total] = await Promise.all([
    db.modCase.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * BOT_PAGE, take: BOT_PAGE, include: { target: userBrief, moderator: userBrief } }),
    db.modCase.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / BOT_PAGE)) };
}

// ── Audit log and promo offers ──────────────────────────────────────────────────────────────────────

export async function botLogs(opts: { action?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.AuditLogWhereInput = { guildId: guildId(), ...(opts.action && opts.action !== "ALL" ? { action: opts.action as AuditAction } : {}) };
  const [rows, total, actions] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * BOT_PAGE, take: BOT_PAGE, include: { actor: userBrief } }),
    db.auditLog.count({ where }),
    db.auditLog.groupBy({ by: ["action"], where: { guildId: guildId() }, _count: { _all: true } }),
  ]);
  return {
    rows,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / BOT_PAGE)),
    actions: actions.map((a) => ({ action: a.action, n: a._count._all })).sort((a, b) => b.n - a.n),
  };
}

/** Invite counts and verification status a staff member can correct, as the bot dashboard allows. */
export async function saveMember(userId: string, form: FormData) {
  const num = (k: string, label: string) => {
    const raw = String(form.get(k) ?? "").trim();
    const n = Number(raw || 0);
    if (!Number.isInteger(n) || n < 0 || n > 1_000_000) throw new UserError(`${label} must be a whole number, 0 or more.`);
    return n;
  };
  const status = String(form.get("verificationStatus") ?? "");
  if (!["UNVERIFIED", "PENDING", "VERIFIED", "DENIED", "SUSPENDED"].includes(status)) throw new UserError("Unknown verification status.");
  const m = await db.member.findUnique({ where: { guildId_userId: { guildId: guildId(), userId } }, select: { id: true } });
  if (!m) throw new UserError("That member isn't in the server's records.");
  await db.member.update({
    where: { id: m.id },
    data: {
      totalInvites: num("totalInvites", "Invites"),
      bonusInvites: num("bonusInvites", "Bonus invites"),
      fakeInvites: num("fakeInvites", "Fake invites"),
      leftInvites: num("leftInvites", "Invites who left"),
      verificationStatus: status as VerificationStatus,
    },
  });
}

export async function botMember(userId: string) {
  const gid = guildId();
  const [m, invited, cases] = await Promise.all([
    db.member.findUnique({ where: { guildId_userId: { guildId: gid, userId } }, include: { user: true } }),
    db.invite.findMany({ where: { guildId: gid, inviterId: userId }, orderBy: { joinedAt: "desc" }, take: 50, include: { invitee: userBrief } }),
    db.modCase.findMany({ where: { guildId: gid, targetId: userId }, orderBy: { createdAt: "desc" }, take: 20, include: { moderator: userBrief } }),
  ]);
  return m ? { m, invited, cases } : null;
}

export async function botPromos() {
  return db.promoOffer.findMany({ where: { guildId: guildId() }, orderBy: { createdAt: "desc" }, take: 200, include: { submittedBy: userBrief } });
}

// ── Servers (subscriptions) ─────────────────────────────────────────────────────────────────────────

export async function botServers() {
  const guilds = await db.guild.findMany({ orderBy: { joinedAt: "asc" } });
  const counts = await db.member.groupBy({ by: ["guildId"], where: { hasLeft: false }, _count: { _all: true } });
  return guilds.map((g) => ({ ...g, members: counts.find((c) => c.guildId === g.id)?._count._all ?? 0, home: g.id === guildId() }));
}

// ── Bot settings (GuildConfig) ──────────────────────────────────────────────────────────────────────

type Kind = "text" | "id" | "int" | "bool" | "long";
/** Every setting the bot dashboard edits, in its groups. Keys are GuildConfig columns. */
export const CONFIG_GROUPS: { title: string; fields: [key: string, label: string, kind: Kind][] }[] = [
  { title: "General", fields: [["prefix", "Command prefix", "text"], ["language", "Language", "text"], ["timezone", "Time zone", "text"], ["defaultCurrency", "Default currency", "text"]] },
  {
    title: "Roles",
    fields: [
      ["verifiedRoleId", "Verified role", "id"], ["unverifiedRoleId", "Unverified role", "id"], ["mutedRoleId", "Muted role", "id"], ["modRoleId", "Moderator role", "id"],
      ["adminRoleId", "Admin role", "id"], ["clipperRoleId", "Clipper role", "id"], ["founderRoleId", "Founder role", "id"], ["supportRoleId", "Support role", "id"],
    ],
  },
  {
    title: "Channels",
    fields: [
      ["welcomeChannelId", "Welcome", "id"], ["verificationChannelId", "Verification", "id"], ["submissionChannelId", "Submissions", "id"], ["leaderboardChannelId", "Leaderboard", "id"],
      ["ticketCategoryId", "Ticket category", "id"], ["accountsChannelId", "Accounts", "id"], ["applicationReviewChannelId", "Application review", "id"],
    ],
  },
  {
    title: "Log channels",
    fields: [
      ["verificationLogChannelId", "Verification log", "id"], ["ticketLogChannelId", "Ticket log", "id"], ["submissionLogChannelId", "Submission log", "id"], ["duplicateLogChannelId", "Duplicate log", "id"],
      ["moderationLogChannelId", "Moderation log", "id"], ["campaignLogChannelId", "Campaign log", "id"], ["errorLogChannelId", "Error log", "id"], ["staffActionLogChannelId", "Staff action log", "id"],
    ],
  },
  { title: "Verification", fields: [["verificationEnabled", "Verification on", "bool"], ["captchaEnabled", "Captcha", "bool"], ["altDetectionEnabled", "Alt detection", "bool"], ["minAccountAgeDays", "Minimum account age (days)", "int"]] },
  {
    title: "XP and invites",
    fields: [
      ["xpPerMessage", "XP per message", "int"], ["xpPerSubmission", "XP per clip", "int"], ["xpPerVerification", "XP for verifying", "int"], ["xpPerInvite", "XP per invite", "int"],
      ["xpCooldownSeconds", "XP cooldown (seconds)", "int"], ["levelUpAnnouncementEnabled", "Announce level-ups", "bool"], ["inviteTrackingEnabled", "Track invites", "bool"], ["fakeInviteThresholdDays", "Fake invite if account younger than (days)", "int"],
    ],
  },
  { title: "Submissions", fields: [["maxDailySubmissions", "Clips per person per day", "int"], ["duplicateCheckEnabled", "Block duplicate links", "bool"], ["autoApproveEnabled", "Approve clips automatically", "bool"]] },
  {
    title: "Moderation",
    fields: [
      ["autoModEnabled", "Auto-mod", "bool"], ["antiSpamEnabled", "Anti-spam", "bool"], ["antiScamEnabled", "Anti-scam", "bool"], ["antiRaidEnabled", "Anti-raid", "bool"],
      ["maxWarnsBeforeMute", "Warnings before mute", "int"], ["maxWarnsBeforeBan", "Warnings before ban", "int"], ["muteDefaultMinutes", "Default mute (minutes)", "int"], ["timeoutDefaultMinutes", "Default timeout (minutes)", "int"],
    ],
  },
  { title: "AI assistant", fields: [["aiEnabled", "AI replies in tickets", "bool"], ["aiModel", "Model", "text"], ["aiKnowledgeBase", "Knowledge base", "long"]] },
];

export async function botConfig() {
  return db.guildConfig.findUnique({ where: { guildId: guildId() } });
}

/**
 * Saves the settings form. Only the listed columns are read, each parsed by its kind; a box left
 * empty keeps an id unset and leaves numbers and text as they were. The bot caches its settings for
 * up to 10 minutes, so changes reach it within that time.
 */
export async function saveBotConfig(form: FormData) {
  const data: Record<string, string | number | boolean | null> = {};
  for (const g of CONFIG_GROUPS) {
    for (const [key, label, kind] of g.fields) {
      const raw = String(form.get(key) ?? "").trim();
      if (kind === "bool") data[key] = form.get(key) === "on";
      else if (kind === "id") {
        if (raw && !/^\d{17,20}$/.test(raw)) throw new UserError(`${label} must be a Discord id (17 to 20 digits), or empty.`);
        data[key] = raw || null;
      } else if (kind === "int") {
        if (!raw) continue;
        const n = Number(raw);
        if (!Number.isInteger(n) || n < 0 || n > 1_000_000) throw new UserError(`${label} must be a whole number, 0 or more.`);
        data[key] = n;
      } else if (kind === "long") data[key] = raw || null;
      else if (raw) data[key] = key === "defaultCurrency" ? raw.toUpperCase().slice(0, 3) : raw.slice(0, 64);
    }
  }
  const gid = guildId();
  await db.guildConfig.upsert({ where: { guildId: gid }, update: data, create: { guildId: gid, ...data } });
}
