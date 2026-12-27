import "server-only";
import { after } from "next/server";
import { headers } from "next/headers";
import { getViewer } from "./auth";
import { db } from "./db";
import { SystemError } from "./result";
import { COLORS, dmAdmins, logChannels, postToChannel, sendDm, type DiscordMessage, type Embed } from "./discord";
import { site } from "@/lib/site";
import { compact, money } from "@/lib/format";
import { platformInfo, type PlatformKey } from "@/lib/platforms";
import { isGoogleId } from "@/lib/identity";
import { emailFromMessage, sendEmail } from "./email";

/**
 * Discord notifications for things that happen on the website. Each one runs after the response is
 * sent, so a slow or failing Discord never slows down or breaks the page.
 */
const later = (task: () => Promise<unknown>) =>
  after(async () => {
    try {
      await task();
    } catch (err) {
      console.warn("[notify]", err);
    }
  });

const app = (path: string) => `${site.url}${path}`;

/** Posts a staff update in its channel, or DMs the admins when no channel is set or the post fails. */
async function tellStaff(channelId: string | null | undefined, message: DiscordMessage) {
  if (!(await postToChannel(channelId, message))) await dmAdmins(message);
}

/** The same error is sent to the admins once per this long (per server instance), so an outage is one DM, not hundreds. */
const ERROR_QUIET_MS = 10 * 60_000;
const lastReported = new Map<string, number>();

/**
 * Tells the admins in Discord that a member hit an error on our side, with the details the member
 * never sees: who, where, the page and the error. `userId` undefined means "whoever is signed in";
 * null means nobody is (sign-in itself failed).
 */
export async function reportError(where: string, err: unknown, userId?: string | null) {
  console.error(`[error] ${where}:`, err);
  const message = err instanceof Error ? err.message : String(err);
  const key = `${where}|${message}`;
  const now = Date.now();
  if (now - (lastReported.get(key) ?? 0) < ERROR_QUIET_MS) return;
  lastReported.set(key, now);
  if (lastReported.size > 500) lastReported.clear();

  let who = userId ?? null;
  let page: string | null = null;
  try {
    if (userId === undefined) who = (await getViewer())?.id ?? null;
    page = (await headers()).get("referer");
  } catch {
    /* outside a request, or the lookup itself failed: report without them */
  }
  // A thrown bug's first stack lines say where it broke; a SystemError's message already does.
  const stack = err instanceof Error && !(err instanceof SystemError) ? err.stack?.split("\n").slice(1, 4).join("\n") : undefined;
  const detail = [message, stack].filter(Boolean).join("\n").slice(0, 900);

  later(async () => {
    const user = who ? await db.user.findUnique({ where: { id: who }, select: { username: true, globalName: true } }) : null;
    const fields: NonNullable<Embed["fields"]> = [{ name: "Error", value: "```\n" + detail + "\n```" }];
    if (page) fields.push({ name: "Page", value: page.slice(0, 300) });
    await dmAdmins({
      embeds: [
        {
          title: "A member hit an error",
          url: who ? app(`/admin/users/${who}`) : undefined,
          color: COLORS.bad,
          description: `${who ? clipperTag(who, user && (user.globalName || user.username)) : "Someone not signed in"} hit an error: ${where}. They were told it's on our side and will be fixed.`,
          fields,
          footer: { text: "The same error is sent once every 10 minutes" },
          timestamp: new Date().toISOString(),
        },
      ],
    });
  });
}

/** Posts new clips to the campaign's log channel, or the bot's submission log: one message per paste. */
/** How staff posts name a clipper: a Discord tag, or the name and "Google account" for those without Discord. */
function clipperTag(id: string, name: string | null | undefined) {
  if (isGoogleId(id)) return `${name || "A clipper"} (Google account, no Discord)`;
  return `<@${id}>${name ? ` (${name})` : ""}`;
}

/**
 * Sends a clipper an update where they can see it: a Discord DM for members who signed in with Discord,
 * an email for those who signed in with Google (to the address saved at their last Google sign-in).
 * Same message either way. Returns whether it went out.
 */
async function tellClipper(userId: string, message: DiscordMessage) {
  if (!isGoogleId(userId)) return sendDm(userId, message);
  const saved = await db.userEmail.findUnique({ where: { userId }, select: { email: true } }).catch(() => null);
  if (!saved?.email) return false;
  const { subject, html, text } = emailFromMessage(message);
  return sendEmail(saved.email, subject, html, text);
}

export function clipsSubmitted(submissionIds: string[]) {
  later(async () => {
    const rows = await db.submission.findMany({
      where: { id: { in: submissionIds } },
      orderBy: { createdAt: "asc" },
      select: { originalUrl: true, user: { select: { id: true, username: true, globalName: true } }, campaign: { select: { name: true, logChannelId: true } } },
    });
    const first = rows[0];
    if (!first) return;
    const channel = first.campaign.logChannelId || (await logChannels())?.submissionLogChannelId;
    const who = clipperTag(first.user.id, first.user.globalName || first.user.username);
    // Discord allows 10 embeds a message; 25 links each covers a full paste of 100.
    const PER_EMBED = 25;
    const embeds: Embed[] = [];
    for (let i = 0; i < rows.length && embeds.length < 10; i += PER_EMBED) {
      const list = rows
        .slice(i, i + PER_EMBED)
        .map((r, j) => (rows.length > 1 ? `${i + j + 1}. ${r.originalUrl}` : r.originalUrl))
        .join("\n");
      embeds.push(
        i === 0
          ? {
              title: rows.length > 1 ? `${rows.length} new clips to review` : "New clip to review",
              url: app("/admin/clips?status=PENDING"),
              color: COLORS.signal,
              description: `${who} submitted ${rows.length > 1 ? `${rows.length} clips` : "a clip"} on the website.\n${list}`,
              fields: [{ name: "Campaign", value: first.campaign.name, inline: true }],
              footer: { text: "Review them in the admin dashboard" },
            }
          : { color: COLORS.signal, description: list },
      );
    }
    await tellStaff(channel, { embeds });
  });
}

/**
 * A clipper moved a verified account to a new username. Staff see it because the account keeps its
 * campaign approvals: if the new name is really a different page, they can step in.
 */
export function accountRenamed(userId: string, accountId: string, platform: PlatformKey, from: string, to: string, followers: number | null) {
  later(async () => {
    const [user, channels, campaigns] = await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { username: true, globalName: true } }),
      logChannels(),
      db.campaignApplicationAccount.count({ where: { accountId, status: "APPROVED" } }),
    ]);
    const who = clipperTag(userId, user && (user.globalName || user.username));
    await tellStaff(channels?.staffActionLogChannelId || channels?.campaignLogChannelId, {
      embeds: [
        {
          title: "Account username changed",
          url: app(`/admin/users/${userId}`),
          color: COLORS.signal,
          description: `${who} changed their ${platformInfo[platform]?.label ?? platform} account from @${from} to @${to}. The new username was proved with the bio code.`,
          fields: [
            { name: "Followers now", value: followers != null ? compact(followers) : "Hidden", inline: true },
            { name: "Approved in", value: campaigns === 1 ? "1 campaign" : `${campaigns} campaigns`, inline: true },
          ],
          footer: { text: "It keeps its campaign approvals and clips" },
        },
      ],
    });
  });
}

/**
 * Accounts a clipper put forward for a campaign that needs staff approval. Goes where the bot posts
 * applications from Discord: the application review channel, else the campaign's or the campaign log.
 */
export function accountsApplied(campaignId: string, userId: string, accountIds: string[]) {
  if (!accountIds.length) return;
  later(async () => {
    const [campaign, user, accounts, channels] = await Promise.all([
      db.campaign.findUnique({ where: { id: campaignId }, select: { name: true, logChannelId: true } }),
      db.user.findUnique({ where: { id: userId }, select: { username: true, globalName: true } }),
      db.socialAccount.findMany({ where: { id: { in: accountIds } }, select: { platform: true, handle: true, followers: true } }),
      logChannels(),
    ]);
    if (!campaign) return;
    const who = clipperTag(userId, user && (user.globalName || user.username));
    const list = accounts
      .map((a) => `• ${platformInfo[a.platform as PlatformKey]?.label ?? a.platform}: @${a.handle}${a.followers != null ? `, ${compact(a.followers)} followers` : ""}`)
      .join("\n");
    await tellStaff(channels?.applicationReviewChannelId || campaign.logChannelId || channels?.campaignLogChannelId, {
      embeds: [
        {
          title: accounts.length > 1 ? `${accounts.length} accounts to approve` : "New account to approve",
          url: app("/admin/applications"),
          color: COLORS.signal,
          description: `${who} applied to join with ${accounts.length > 1 ? "these accounts" : "this account"}:\n${list}`,
          fields: [{ name: "Campaign", value: campaign.name, inline: true }],
          footer: { text: "Approve or decline them in the admin dashboard" },
        },
      ],
    });
  });
}

/** Tells a clipper one of their accounts was accepted in a campaign, so they can start posting with it. */
export function accountApproved(userId: string, campaignId: string, campaignName: string, platform: string, handle: string) {
  later(async () => {
    await tellClipper(userId, {
      embeds: [
        {
          title: `You're in: ${campaignName}`,
          url: app(`/app/campaigns/${campaignId}`),
          color: COLORS.good,
          description: `@${handle} (${platformInfo[platform as PlatformKey]?.label ?? platform}) was approved for ${campaignName}. You can post with it and submit your clips now.`,
          footer: { text: "The brief and rules are on the campaign's page on viralytics.online" },
        },
      ],
    });
  });
}

/** Tells a clipper one of their accounts wasn't accepted in a campaign, with the reason staff gave. */
export function accountDeclined(userId: string, campaignId: string, campaignName: string, platform: string, handle: string, note: string) {
  later(async () => {
    await tellClipper(userId, {
      embeds: [
        {
          title: "An account wasn't accepted",
          url: app(`/app/campaigns/${campaignId}`),
          color: COLORS.bad,
          description: [
            `@${handle} (${platformInfo[platform as PlatformKey]?.label ?? platform}) wasn't accepted in ${campaignName}.`,
            note ? `\nReason: ${note}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          footer: { text: "You can see this on the campaign's page on viralytics.online" },
        },
      ],
    });
  });
}

/** Tells a clipper staff took them out of a campaign, with the reason if one was given. */
export function removedFromCampaign(userId: string, campaignId: string, campaignName: string, note: string) {
  later(async () => {
    await tellClipper(userId, {
      embeds: [
        {
          title: `You were removed from ${campaignName}`,
          url: app(`/app/campaigns/${campaignId}`),
          color: COLORS.bad,
          description: [
            `The team removed you from ${campaignName}, so you can't send new clips to it. Clips you already sent and what they earned stay on your account.`,
            note ? `\nReason: ${note}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          footer: { text: "You can see this on the campaign's page on viralytics.online" },
        },
      ],
    });
  });
}

/** Tells a clipper their removal was undone: they're in again, or (`isIn` false) free to join again. */
export function backInCampaign(userId: string, campaignId: string, campaignName: string, isIn: boolean) {
  later(async () => {
    await tellClipper(userId, {
      embeds: [
        {
          title: isIn ? `You're back in: ${campaignName}` : `You can join ${campaignName} again`,
          url: app(`/app/campaigns/${campaignId}`),
          color: COLORS.good,
          description: isIn ? `The team let you back into ${campaignName}. You can submit clips to it again.` : `The team lifted your removal from ${campaignName}. Join it again with one of your accounts to submit clips.`,
          footer: { text: "The brief and rules are on the campaign's page on viralytics.online" },
        },
      ],
    });
  });
}

/** Tells each clipper how their clips were reviewed: one DM per person, however many clips. */
export function clipsReviewed(ids: string[], status: "APPROVED" | "REJECTED" | string, note: string | null | undefined) {
  if (status !== "APPROVED" && status !== "REJECTED") return;
  later(async () => {
    const rows = await db.submission.findMany({
      where: { id: { in: ids } },
      select: { userId: true, originalUrl: true, campaign: { select: { name: true, analyticsRequired: true } } },
    });
    const byUser = Map.groupBy(rows, (r) => r.userId);
    const ok = status === "APPROVED";
    await Promise.all(
      [...byUser].map(([userId, clips]) => {
        // Campaigns that ask for analytics want them as soon as a clip is approved.
        const asked = ok ? clips.filter((c) => c.campaign.analyticsRequired).length : 0;
        return tellClipper(userId, {
          embeds: [
            {
              title: ok ? (clips.length === 1 ? "Your clip was approved" : `${clips.length} of your clips were approved`) : clips.length === 1 ? "Your clip wasn't approved" : `${clips.length} of your clips weren't approved`,
              url: app(asked ? "/app/clips?status=APPROVED#analytics" : "/app/clips"),
              color: ok ? COLORS.good : COLORS.bad,
              description: [
                ...clips.slice(0, 10).map((c) => `• ${c.campaign.name}: ${c.originalUrl}`),
                clips.length > 10 ? `…and ${clips.length - 10} more` : "",
                !ok && note ? `\nReason: ${note}` : "",
                ok ? "\nViews on approved clips count toward your earnings." : "",
                asked
                  ? `\n**Upload your analytics:** ${asked < clips.length ? `${asked} of these clips are in campaigns that ask` : asked === 1 ? "this clip's campaign asks" : "these clips' campaigns ask"} for screenshots of each clip's analytics and audience demographics, or a screen recording. Open My clips on viralytics.online, then Approved. Your earnings there are paid once the team approves them.`
                  : "",
              ]
                .filter(Boolean)
                .join("\n"),
              footer: { text: "See all your clips on viralytics.online" },
            },
          ],
        });
      }),
    );
  });
}

/**
 * Asks everyone with approved clips in a campaign to upload their analytics, when the campaign starts
 * asking: one DM per clipper, saying how many clips. Clips approved later are asked in their approval DM.
 */
export function analyticsRequested(campaignId: string) {
  later(async () => {
    const c = await db.campaign.findUnique({ where: { id: campaignId }, select: { name: true } });
    if (!c) return;
    const clips = await db.submission.findMany({ where: { campaignId, status: "APPROVED" }, select: { userId: true } });
    const perUser = Map.groupBy(clips, (s) => s.userId);
    for (const [userId, mine] of perUser) {
      const n = mine.length;
      await tellClipper(userId, {
        embeds: [
          {
            title: `Upload your analytics for ${c.name}`,
            url: app("/app/clips?status=APPROVED#analytics"),
            color: COLORS.signal,
            description: `Upload screenshots of the analytics and audience demographics for ${n === 1 ? "your approved clip" : `each of your ${n} approved clips`}. A screen recording works too. Open My clips on viralytics.online, then Approved. Your earnings in this campaign are paid once the team approves your analytics.`,
          },
        ],
      });
    }
  });
}

/** Tells a clipper how the analytics they uploaded for a clip were reviewed. */
export function analyticsReviewed(reportId: string) {
  later(async () => {
    const r = await db.analyticsReport.findUnique({
      where: { id: reportId },
      select: { userId: true, status: true, reviewNote: true, submission: { select: { originalUrl: true, campaign: { select: { name: true } } } } },
    });
    if (!r || r.status === "PENDING") return;
    const ok = r.status === "APPROVED";
    await tellClipper(r.userId, {
      embeds: [
        {
          title: ok ? "Your analytics were approved" : "Your analytics need another look",
          url: app("/app/clips?status=APPROVED#analytics"),
          color: ok ? COLORS.good : COLORS.bad,
          description: [
            `${r.submission.campaign.name}: ${r.submission.originalUrl}`,
            r.reviewNote ? `\n${ok ? "Note" : "What's missing"}: ${r.reviewNote}` : "",
            ok ? "" : "\nUpload them again from My clips, under Approved.",
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ],
    });
  });
}

/** Tells a clipper their payout was sent, or that it failed. */
export function payoutUpdated(payoutId: string) {
  later(async () => {
    const p = await db.payout.findUnique({ where: { id: payoutId }, select: { userId: true, amount: true, currency: true, status: true, transactionId: true } });
    if (!p || (p.status !== "COMPLETED" && p.status !== "FAILED")) return;
    const amount = money(Number(p.amount), p.currency, { cents: true });
    await tellClipper(p.userId, {
      embeds: [
        {
          title: p.status === "COMPLETED" ? `Your payout of ${amount} was sent` : `Your payout of ${amount} didn't go through`,
          url: app("/app/payouts"),
          color: p.status === "COMPLETED" ? COLORS.good : COLORS.bad,
          description:
            p.status === "COMPLETED"
              ? `${p.transactionId ? `Reference: ${p.transactionId}\n` : ""}Thanks for clipping with Viralytics.`
              : "Check your payment details on the Earnings page, or open a support ticket in the Discord.",
        },
      ],
    });
  });
}

/** Lets the admins know a clipper asked to be paid. */
export function payoutRequested(payoutId: string) {
  later(async () => {
    const p = await db.payout.findUnique({
      where: { id: payoutId },
      select: { amount: true, currency: true, paymentMethod: true, user: { select: { id: true, username: true, globalName: true } } },
    });
    if (!p) return;
    await dmAdmins({
      embeds: [
        {
          title: `Payout request: ${money(Number(p.amount), p.currency, { cents: true })}`,
          url: app("/admin/payouts"),
          color: COLORS.signal,
          description: `${p.user.globalName || p.user.username} (<@${p.user.id}>) asked to be paid.\nPay to: ${p.paymentMethod ?? "not given"}`,
        },
      ],
    });
  });
}

/** Lets the admins know a brand or visitor sent the contact form. */
export function inquiryReceived(inquiryId: string) {
  later(async () => {
    const i = await db.inquiry.findUnique({ where: { id: inquiryId }, select: { kind: true, name: true, email: true, company: true, message: true } });
    if (!i) return;
    await dmAdmins({
      embeds: [
        {
          title: `${i.kind === "support" ? "Support request" : "New inquiry"} from ${i.name}${i.company ? ` (${i.company})` : ""}`,
          url: app("/admin/inquiries"),
          color: COLORS.signal,
          description: `${i.email}\n\n${i.message.slice(0, 1500)}`,
        },
      ],
    });
  });
}
