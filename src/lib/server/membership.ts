import "server-only";
import { cache } from "react";
import { db } from "./db";
import { botApi } from "./discord";
import { guildId } from "./env";

/**
 * Removed from a campaign by staff.
 *
 * A removal is stored on the person's CampaignApplication without a column of its own: the application and
 * every account in it become REJECTED (so the Discord bot, which reads those statuses, sees them as not in),
 * and `reviewedBy` holds this prefix plus the admin's id. The prefix is what tells a removal from an ordinary
 * decline: a declined clipper can apply again with another account, a removed one can't come back until staff
 * let them in. Any later approval writes a plain id over it, which ends the removal.
 */
const REMOVED = "removed:";

export const removedBy = (adminId: string) => `${REMOVED}${adminId}`;
export const isRemoved = (reviewedBy: string | null | undefined) => Boolean(reviewedBy?.startsWith(REMOVED));
/** The staff member's id from `reviewedBy`, whether it records a review or a removal. */
export const reviewerId = (reviewedBy: string | null | undefined) => (reviewedBy ? reviewedBy.replace(REMOVED, "") : null);

/** Matches the application of someone removed from a campaign. */
export const removedApplication = { reviewedBy: { startsWith: REMOVED } };

/** What a removed clipper reads when they try to join or submit. */
export const REMOVED_MESSAGE = "The team removed you from this campaign, so you can't join it or send clips to it.";

/** The removal of a clipper from a campaign, with the reason staff gave, or null when they weren't removed. */
export const removalFrom = cache(async (campaignId: string, userId: string): Promise<{ note: string | null; at: Date | null } | null> => {
  const a = await db.campaignApplication.findFirst({ where: { campaignId, userId, ...removedApplication }, select: { reviewNote: true, reviewedAt: true } });
  return a ? { note: a.reviewNote, at: a.reviewedAt } : null;
});

/** Gives the campaign's Discord role when the bot token is configured. Best effort. */
export async function grantCampaignRole(userId: string, roleId: string | null, reason = "Joined campaign on viralytics.online") {
  if (!roleId) return;
  await botApi(`/guilds/${guildId()}/members/${userId}/roles/${roleId}`, { method: "PUT", reason });
}

/** Takes the campaign's Discord role away again. Best effort, like giving it. */
export async function revokeCampaignRole(userId: string, roleId: string | null) {
  if (!roleId) return;
  await botApi(`/guilds/${guildId()}/members/${userId}/roles/${roleId}`, { method: "DELETE", reason: "Removed from campaign on viralytics.online" });
}
