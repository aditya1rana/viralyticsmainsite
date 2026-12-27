"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import type { SubmissionStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/server/auth";
import { attempt, SORRY, UserError, type ActionResult } from "@/lib/server/result";
import { checkViewSyncRun, startViewSync, type RunCheck, type SyncMode, type SyncRun, type SyncStart } from "@/lib/server/viewSync";
import { CAMPAIGNS_TAG } from "@/lib/server/campaigns";
import { CAMPAIGN_IMAGES_TAG, removeCampaignImage, setCampaignImage } from "@/lib/server/campaignImages";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import {
  adminAddClips,
  adminDisconnectAccount,
  createPayout,
  reviewApplicationAccount,
  quickSaveCampaign,
  reviewSubmissions,
  saveCampaign,
  setCampaignStatus,
  setPayoutStatus,
  stopCollectingAnalytics,
  setSubmissionViews,
} from "@/lib/server/admin";
import { revokeLogin } from "@/lib/server/logins";
import { addAccountToCampaign, letBackIn, removeFromCampaign } from "@/lib/server/campaignPeople";
import { accountApproved, accountDeclined, analyticsReviewed, backInCampaign, removedFromCampaign, reportError } from "@/lib/server/notify";
import { reviewAnalytics } from "@/lib/server/clipAnalytics";
import { COLLECTING_ANALYTICS } from "@/lib/clipAnalytics";
import { setInquiryHandled } from "@/lib/server/inquiries";

// Every action re-checks the admin list itself; the page being hidden is not the protection.

export async function saveCampaignAction(_: unknown, form: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "") || null;
  let savedId = id;
  const result = await attempt<undefined>(async () => {
    const c = await saveCampaign(id, form, admin.id);
    savedId = c.id;
    updateTag(CAMPAIGNS_TAG);
    return { ok: true, message: "Saved." };
  });
  if (result.ok && !id) redirect(`/admin/campaigns/${savedId}/edit?created=1`);
  return result;
}

export async function quickSaveCampaignAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const id = String(form.get("id") ?? "");
    await quickSaveCampaign(id, form);
    updateTag(CAMPAIGNS_TAG);
    updateTag(`campaign:${id}`);
    return { ok: true, message: "Saved." };
  });
}

export async function addClipAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const id = String(form.get("campaignId") ?? "");
    const { added, problems } = await adminAddClips(id, form, admin.id);
    if (added) {
      updateTag(CAMPAIGNS_TAG);
      updateTag(`campaign:${id}`);
    }
    const done = added ? `Added ${added} clip${added === 1 ? "" : "s"}.` : "";
    if (!problems.length) return { ok: true, message: done };
    if (added) refresh(); // show the ones that went in; attempt() only refreshes on full success
    const why = problems.map((p) => `${p.url}: ${p.error}`).join(" ");
    return { ok: false, error: `${done ? `${done} ` : ""}Not added: ${why}` };
  });
}

export async function campaignStatusAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const status = String(form.get("status"));
    if (status !== "ACTIVE" && status !== "PAUSED" && status !== "CLOSED" && status !== COLLECTING_ANALYTICS) throw new UserError("Unknown status.");
    await setCampaignStatus(String(form.get("id")), status);
    updateTag(CAMPAIGNS_TAG);
    return { ok: true };
  });
}

/** Uploads, replaces or removes a campaign's photo (form field "photo", or "remove"). */
export async function campaignPhotoAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const id = String(form.get("id") ?? "");
    const exists = await db.campaign.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
    if (!exists) throw new UserError("That campaign doesn't exist.");
    if (form.get("remove")) {
      await removeCampaignImage(id);
    } else {
      const file = form.get("photo");
      if (!(file instanceof File) || file.size === 0) throw new UserError("Choose an image first.");
      await setCampaignImage(id, file);
    }
    updateTag(CAMPAIGN_IMAGES_TAG);
    updateTag(CAMPAIGNS_TAG);
    updateTag(`campaign:${id}`);
    return { ok: true, message: form.get("remove") ? "Photo removed." : "Photo saved. It shows on the campaign cards and pages now." };
  });
}

const REVIEWABLE: SubmissionStatus[] = ["APPROVED", "REJECTED", "PENDING", "FLAGGED", "DELETED"];

export async function reviewClipsAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const status = String(form.get("decision")) as SubmissionStatus;
    if (!REVIEWABLE.includes(status)) throw new UserError("Pick approve, reject or flag.");
    const ids = form.getAll("id").map(String);
    const note = form.has("note") ? String(form.get("note") ?? "").trim() : undefined;
    const n = await reviewSubmissions(ids, status, admin.id, note);
    updateTag(CAMPAIGNS_TAG);
    const verb = { APPROVED: "Approved", REJECTED: "Rejected", PENDING: "Moved back to pending", FLAGGED: "Flagged", DELETED: "Removed" }[status];
    return { ok: true, message: n ? `${verb} ${n} clip${n === 1 ? "" : "s"}.` : "Nothing changed." };
  });
}

export async function clipViewsAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const likes = String(form.get("likes") ?? "").trim();
    await setSubmissionViews(String(form.get("id")), Number(String(form.get("views")).replace(/,/g, "")), likes ? Number(likes.replace(/,/g, "")) : null);
    updateTag(CAMPAIGNS_TAG);
    return { ok: true, message: "Views saved." };
  });
}

/**
 * Starts refreshing views for a campaign (smart or full), or for chosen clips in it. YouTube is
 * saved before this returns; Instagram and TikTok come back as runs for checkViewSyncAction.
 */
export async function startViewSyncAction(campaignId: string, mode: SyncMode, ids?: string[]): Promise<ActionResult<SyncStart>> {
  await requireAdmin();
  return syncStep(async () => {
    const out = await startViewSync(String(campaignId), mode === "full" ? "full" : "smart", Array.isArray(ids) ? ids.map(String) : undefined);
    if (out.updated) updateTag(CAMPAIGNS_TAG);
    return out;
  });
}

/** Whether one Instagram, TikTok or X run has finished; saves its views when it has. */
export async function checkViewSyncAction(campaignId: string, run: SyncRun): Promise<ActionResult<RunCheck>> {
  await requireAdmin();
  return syncStep(async () => {
    const platform = run?.platform === "TIKTOK" || run?.platform === "X_VIDEOS" ? run.platform : "INSTAGRAM_REELS";
    const ids = Array.isArray(run?.ids) ? run.ids.map(String) : [];
    const out = await checkViewSyncRun(String(campaignId), { platform, runId: String(run?.runId ?? ""), ids });
    if (out.state === "done" && out.updated) updateTag(CAMPAIGNS_TAG);
    return out;
  });
}

// Like attempt(), without re-rendering the page on every progress check: the page refreshes itself
// once the views are in. Admins see the reason for expected problems (Apify credit, a missing key).
async function syncStep<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof UserError) return { ok: false, error: err.message };
    await reportError("Refreshing clip views", err);
    return { ok: false, error: SORRY };
  }
}

export async function reviewApplicationAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const approve = form.get("decision") === "APPROVED";
    const note = String(form.get("note") ?? "").trim().slice(0, 500);
    const row = await reviewApplicationAccount(String(form.get("id")), approve, admin.id, note);
    updateTag(`campaign:${row.application.campaignId}`);
    if (approve) accountApproved(row.application.userId, row.application.campaignId, row.application.campaign.name, row.account.platform, row.account.handle);
    else accountDeclined(row.application.userId, row.application.campaignId, row.application.campaign.name, row.account.platform, row.account.handle, note);
    return { ok: true, message: approve ? "Approved." : "Declined." };
  });
}

/** Takes someone out of a campaign (fields: campaignId, userId, note) and tells them, with the reason if one was given. */
export async function removeFromCampaignAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const campaignId = String(form.get("campaignId") ?? "");
    const userId = String(form.get("userId") ?? "");
    const note = String(form.get("note") ?? "").trim().slice(0, 500);
    const c = await removeFromCampaign(campaignId, userId, admin.id, note);
    updateTag(`campaign:${campaignId}`);
    removedFromCampaign(userId, campaignId, c.name, note);
    return { ok: true, message: "Removed." };
  });
}

/** Undoes a removal (fields: campaignId, userId) and tells the clipper. */
export async function letBackInAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const campaignId = String(form.get("campaignId") ?? "");
    const userId = String(form.get("userId") ?? "");
    const back = await letBackIn(campaignId, userId, admin.id);
    updateTag(`campaign:${campaignId}`);
    backInCampaign(userId, campaignId, back.campaign.name, back.in);
    return { ok: true, message: back.in ? "They're back in." : "They can join again." };
  });
}

/** Puts another of a clipper's verified accounts in a campaign, approved (fields: campaignId, accountId). */
export async function addAccountToCampaignAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const campaignId = String(form.get("campaignId") ?? "");
    const { campaign, account } = await addAccountToCampaign(campaignId, String(form.get("accountId") ?? ""), admin.id);
    updateTag(`campaign:${campaignId}`);
    accountApproved(account.userId, campaignId, campaign.name, account.platform, account.handle);
    return { ok: true, message: "Added." };
  });
}

export async function disconnectAccountAdminAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    await adminDisconnectAccount(String(form.get("id")));
    return { ok: true, message: "Disconnected." };
  });
}

export async function createPayoutAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    await createPayout(form, admin.id);
    return { ok: true, message: "Payout added." };
  });
}

export async function payoutStatusAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const status = String(form.get("status"));
    if (!["PROCESSING", "COMPLETED", "FAILED", "CANCELLED"].includes(status)) throw new UserError("Unknown status.");
    await setPayoutStatus(String(form.get("id")), status as "COMPLETED", admin.id, String(form.get("transactionId") ?? "").trim() || null);
    return { ok: true };
  });
}

export async function revokeLoginAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    await revokeLogin(String(form.get("id") ?? ""));
    return { ok: true };
  });
}

export async function inquiryHandledAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    await setInquiryHandled(String(form.get("id") ?? ""), form.get("handled") === "1" ? admin.id : null);
    return { ok: true };
  });
}

// ── Clip analytics ──────────────────────────────────────────────────────────────────────────────────

/** Approves or rejects one clip's analytics (fields: id, decision, note) and DMs the clipper. */
export async function reviewAnalyticsAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const id = String(form.get("id") ?? "");
    const decision = form.get("decision") === "APPROVED" ? "APPROVED" : "REJECTED";
    await reviewAnalytics(id, decision, String(form.get("note") ?? ""), admin.id);
    analyticsReviewed(id);
    return { ok: true, message: decision === "APPROVED" ? "Approved." : "Sent back to the clipper." };
  });
}

/** Stops asking a campaign's clippers for analytics, so their earnings there can be paid without them. */
export async function stopAnalyticsAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    await stopCollectingAnalytics(String(form.get("id") ?? ""));
    updateTag(CAMPAIGNS_TAG);
    return { ok: true, message: "Analytics are no longer needed for this campaign." };
  });
}
