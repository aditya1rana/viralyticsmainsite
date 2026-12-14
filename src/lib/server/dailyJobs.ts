import "server-only";
import { revalidateTag } from "next/cache";
import { db } from "./db";
import { guildId } from "./env";
import { CAMPAIGNS_TAG, statsFor } from "./campaigns";
import { COLORS, dmAdmins, logChannels, postToChannel, type Embed } from "./discord";
import { apifyUsage } from "./apifyBudget";
import { site } from "@/lib/site";
import { compact, money, whole } from "@/lib/format";

// Jobs Vercel runs once a day (vercel.json crons; the free plan allows daily). Each one is cheap: a
// few counts and at most one Discord message, so the daily run stays well inside the free tier.

const admin = (path: string) => `${site.earnUrl}${path}`;
const DAY = 86_400_000;
/** Clips older than this and still pending get a reminder. */
const PENDING_REMIND_HOURS = 48;

/** Clips that have waited over two days for review, by campaign, as one DM to the admins. */
export async function remindPendingClips() {
  const cutoff = new Date(Date.now() - PENDING_REMIND_HOURS * 3_600_000);
  const rows = await db.submission.groupBy({
    by: ["campaignId"],
    where: { guildId: guildId(), status: "PENDING", createdAt: { lt: cutoff } },
    _count: { _all: true },
    _min: { createdAt: true },
  });
  if (!rows.length) return { waiting: 0 };
  const names = new Map(
    (await db.campaign.findMany({ where: { id: { in: rows.map((r) => r.campaignId) } }, select: { id: true, name: true } })).map((c) => [c.id, c.name]),
  );
  const total = rows.reduce((n, r) => n + r._count._all, 0);
  const lines = rows
    .toSorted((a, b) => b._count._all - a._count._all)
    .slice(0, 15)
    .map((r) => {
      const days = Math.floor((Date.now() - (r._min.createdAt?.getTime() ?? Date.now())) / DAY);
      return `• [${names.get(r.campaignId) ?? "A campaign"}](${admin(`/admin/clips?campaign=${r.campaignId}&status=PENDING`)}): ${whole(r._count._all)} waiting, oldest ${days} days`;
    });
  await dmAdmins({
    embeds: [
      {
        title: `${whole(total)} clip${total === 1 ? " has" : "s have"} waited over 2 days for review`,
        url: admin("/admin/clips"),
        color: COLORS.signal,
        description: lines.join("\n"),
        footer: { text: "Clippers are waiting on these. This reminder comes once a day while any are left." },
      },
    ],
  });
  return { waiting: total };
}

/** DMs the admins about clip analytics that have waited over 2 days for review: their clippers can't be paid until then. */
export async function remindPendingAnalytics() {
  const cutoff = new Date(Date.now() - PENDING_REMIND_HOURS * 3_600_000);
  const waiting = await db.analyticsReport.count({ where: { guildId: guildId(), status: "PENDING", updatedAt: { lt: cutoff } } });
  if (!waiting) return { waiting };
  await dmAdmins({
    embeds: [
      {
        title: `${whole(waiting)} clip analytics upload${waiting === 1 ? " has" : "s have"} waited over 2 days for review`,
        url: admin("/admin/analytics"),
        color: COLORS.signal,
        description: "Those clippers can't be paid for their campaigns until their analytics are approved.",
      },
    ],
  });
  return { waiting };
}

/**
 * Pauses live campaigns whose approved views have used up their budget, so they stop taking clips
 * the brand won't pay for. Staff can raise the budget and set it live again.
 */
export async function pauseSpentCampaigns() {
  const live = await db.campaign.findMany({ where: { guildId: guildId(), status: "ACTIVE", contractValue: { gt: 0 } } });
  if (!live.length) return { paused: [] as string[] };
  const stats = await statsFor(live);
  const spent = live.filter((c) => {
    const s = stats.get(c.id);
    return s?.remaining != null && s.remaining <= 0;
  });
  const paused: string[] = [];
  for (const c of spent) {
    const done = await db.campaign.updateMany({ where: { id: c.id, status: "ACTIVE" }, data: { status: "PAUSED" } });
    if (done.count) paused.push(c.id);
  }
  if (!paused.length) return { paused };
  revalidateTag(CAMPAIGNS_TAG, { expire: 0 });
  for (const id of paused) revalidateTag(`campaign:${id}`, { expire: 0 });
  const list = spent
    .filter((c) => paused.includes(c.id))
    .map((c) => `• [${c.name}](${admin(`/admin/campaigns/${c.id}`)}): ${money(Number(c.contractValue), c.currency || "USD")} budget used up`)
    .join("\n");
  const message = {
    embeds: [
      {
        title: paused.length === 1 ? "A campaign hit its budget and was paused" : `${paused.length} campaigns hit their budget and were paused`,
        color: COLORS.bad,
        description: `${list}\n\nClippers can't send new clips to a paused campaign. To keep it going, raise the budget and set it live again.`,
      },
    ],
  };
  const channel = (await logChannels())?.campaignLogChannelId;
  if (!(await postToChannel(channel, message))) await dmAdmins(message);
  return { paused };
}

/** Monday's summary of the past week for the admins. */
export async function weeklyDigest() {
  const gid = guildId();
  const since = new Date(Date.now() - 7 * DAY);
  const [submitted, approved, rejected, pending, accounts, live, paidOut, usage] = await Promise.all([
    db.submission.count({ where: { guildId: gid, createdAt: { gte: since }, status: { not: "DELETED" } } }),
    db.submission.count({ where: { guildId: gid, status: "APPROVED", reviewedAt: { gte: since } } }),
    db.submission.count({ where: { guildId: gid, status: "REJECTED", reviewedAt: { gte: since } } }),
    db.submission.count({ where: { guildId: gid, status: "PENDING" } }),
    db.socialAccount.count({ where: { guildId: gid, status: "VERIFIED", verifiedAt: { gte: since } } }),
    db.campaign.count({ where: { guildId: gid, status: "ACTIVE" } }),
    db.payout.aggregate({ where: { guildId: gid, status: "COMPLETED", updatedAt: { gte: since } }, _sum: { amount: true }, _count: { _all: true } }),
    apifyUsage(),
  ]);
  const views = await db.submission.aggregate({ where: { guildId: gid, createdAt: { gte: since }, status: { notIn: ["DELETED", "REJECTED"] } }, _sum: { viewsCount: true } });
  const fields: Embed["fields"] = [
    { name: "Clips submitted", value: whole(submitted), inline: true },
    { name: "Approved", value: whole(approved), inline: true },
    { name: "Rejected", value: whole(rejected), inline: true },
    { name: "Waiting for review", value: whole(pending), inline: true },
    { name: "Views on this week's clips", value: compact(views._sum.viewsCount ?? 0), inline: true },
    { name: "Accounts verified", value: whole(accounts), inline: true },
    { name: "Live campaigns", value: whole(live), inline: true },
    { name: "Payouts completed", value: `${whole(paidOut._count._all)} (${money(Number(paidOut._sum.amount ?? 0), "USD")})`, inline: true },
    {
      name: "Apify credit this month",
      value: usage && usage.limit > 0 ? `$${usage.used.toFixed(2)} of $${usage.limit.toFixed(2)} (${Math.round(usage.share * 100)}%)` : "Couldn't check",
      inline: true,
    },
  ];
  await dmAdmins({ embeds: [{ title: "Your week on Viralytics", url: admin("/admin"), color: COLORS.signal, fields, footer: { text: "Sent every Monday" } }] });
  return { sent: true };
}
