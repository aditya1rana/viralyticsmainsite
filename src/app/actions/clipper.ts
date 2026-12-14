"use server";

import { updateTag } from "next/cache";
import { requireViewer } from "@/lib/server/auth";
import { attempt, SORRY, UserError, type ActionResult } from "@/lib/server/result";
import { disconnectAccount, refreshAccount, renameAccount, setAccountDetails, startConnection, verifyAccount } from "@/lib/server/accounts";
import { accountRenamed, reportError } from "@/lib/server/notify";
import { planAnalyticsUpload, saveAnalyticsReport, type PlannedFile } from "@/lib/server/clipAnalytics";
import { joinCampaign, requestPayout, submitClips } from "@/lib/server/clipper";
import { MAX_CLIPS_PER_PASTE, splitLinks, type SubmitClipsData } from "@/lib/clips";
import { money } from "@/lib/format";
import { isAudience, isConnectable, isNiche } from "@/lib/platforms";
import { CAMPAIGNS_TAG } from "@/lib/server/campaigns";

const member = async () => {
  const viewer = await requireViewer();
  if (!viewer.canClip) throw new UserError("Join the Viralytics Discord first, then sign in again.");
  return viewer;
};

export async function connectAccountAction(_: unknown, form: FormData): Promise<ActionResult<{ accountId: string; code: string; handle: string }>> {
  return attempt(async () => {
    const viewer = await requireViewer();
    const platform = String(form.get("platform") ?? "");
    if (!isConnectable(platform)) throw new UserError("Pick Instagram, TikTok, YouTube or X.");
    const niche = String(form.get("niche") ?? "");
    const audience = String(form.get("audience") ?? "");
    if (!isNiche(niche)) throw new UserError("Pick the page's niche. Choose Not sure if you don't know.");
    if (!isAudience(audience)) throw new UserError("Pick where the page's audience is. Choose Not sure if you don't know.");
    const account = await startConnection(viewer.id, platform, String(form.get("handle") ?? ""), { niche, audience });
    return { ok: true, data: { accountId: account.id, code: account.verificationCode, handle: account.handle } };
  });
}

export async function verifyAccountAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await requireViewer();
    const outcome = await verifyAccount(String(form.get("accountId") ?? ""), viewer.id);
    return outcome.verified ? { ok: true, message: "Verified. Remove the code from your bio now. Your account stays connected." } : { ok: false, error: outcome.reason };
  });
}

export async function refreshAccountAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await requireViewer();
    await refreshAccount(String(form.get("accountId") ?? ""), viewer.id);
    return { ok: true, message: "Follower count updated." };
  });
}

export async function renameAccountAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await requireViewer();
    const accountId = String(form.get("accountId") ?? "");
    const outcome = await renameAccount(accountId, viewer.id, String(form.get("handle") ?? ""));
    if (!outcome.renamed) return { ok: false, error: outcome.reason };
    accountRenamed(viewer.id, accountId, outcome.platform, outcome.from, outcome.to, outcome.followers);
    return { ok: true, message: `Updated to @${outcome.to}. Clips from @${outcome.to} can be submitted now, and you can take the code out of your bio.` };
  });
}

export async function accountDetailsAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await requireViewer();
    const niche = String(form.get("niche") ?? "");
    const audience = String(form.get("audience") ?? "");
    await setAccountDetails(
      String(form.get("accountId") ?? ""),
      viewer.id,
      isNiche(niche) ? niche : null,
      isAudience(audience) ? audience : null,
    );
    return { ok: true, message: "Saved." };
  });
}

export async function disconnectAccountAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await requireViewer();
    await disconnectAccount(String(form.get("accountId") ?? ""), viewer.id);
    return { ok: true, message: "Disconnected." };
  });
}

export async function joinCampaignAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await member();
    const campaignId = String(form.get("campaignId") ?? "");
    const result = await joinCampaign(campaignId, viewer.id, form.getAll("accountId").map(String));
    updateTag(`campaign:${campaignId}`);
    return {
      ok: true,
      message: result.autoApproved ? "You're in. Post your clips and submit the links below." : "Sent for review. The team usually decides within a day.",
    };
  });
}

/** Submits the pasted links, one or up to MAX_CLIPS_PER_PASTE at once. */
export async function submitClipAction(_: unknown, form: FormData): Promise<ActionResult<SubmitClipsData>> {
  return attempt(async () => {
    const viewer = await member();
    const campaignId = String(form.get("campaignId") ?? "");
    const links = splitLinks(String(form.get("urls") ?? ""));
    if (!links.length) throw new UserError("Paste at least one video link.");
    if (links.length > MAX_CLIPS_PER_PASTE) {
      throw new UserError(`You can submit up to ${MAX_CLIPS_PER_PASTE} links at once, and this has ${links.length}. Submit the rest in a second paste.`);
    }
    const results = await submitClips(viewer.id, campaignId, links);
    const done = results.filter((r) => r.ok);
    const failed = results.flatMap((r) => (r.ok ? [] : [{ url: r.url, error: r.error }]));
    if (done.length) {
      updateTag(`campaign:${campaignId}`);
      updateTag(CAMPAIGNS_TAG);
    }
    const data = { submitted: done.length, failed };
    const only = results.length === 1 ? results[0] : null;
    if (only) return only.ok ? { ok: true, message: `Submitted (#${only.shortId}). It's waiting for review.`, data } : { ok: false, error: only.error };
    if (!done.length) return { ok: false, error: `None of the ${results.length} links went in. Each one's reason is below.`, data };
    const clips = `${done.length} clip${done.length === 1 ? "" : "s"}`;
    return {
      ok: true,
      message: failed.length ? `Submitted ${clips}. ${failed.length} didn't go in; they're left in the box with the reasons below.` : `Submitted ${clips}. They're waiting for review.`,
      data,
    };
  });
}

export async function requestPayoutAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await member();
    const amount = await requestPayout(viewer.id, String(form.get("paymentMethod") ?? ""));
    return { ok: true, message: `Requested ${money(amount, "USD", { cents: true })}. You'll get a Discord DM when it's sent.` };
  });
}

// ── Clip analytics ──────────────────────────────────────────────────────────────────────────────────

const analyticsStep = async <T>(fn: () => Promise<T>): Promise<ActionResult<T>> => {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof UserError) return { ok: false, error: err.message };
    await reportError("Uploading clip analytics", err);
    return { ok: false, error: SORRY };
  }
};

const strings = (v: unknown) => (Array.isArray(v) ? v.map(String).slice(0, 50) : []);

/** Signed upload links for the files the clipper picked. Nothing is saved yet. */
export async function planAnalyticsAction(submissionId: string, keep: string[], add: PlannedFile[]): Promise<ActionResult<{ key: string; type: string; url: string }[]>> {
  const viewer = await member();
  const files = (Array.isArray(add) ? add : []).slice(0, 20).map((f) => ({ name: String(f?.name ?? ""), type: String(f?.type ?? ""), size: Number(f?.size) || 0 }));
  return analyticsStep(() => planAnalyticsUpload(viewer.id, String(submissionId), strings(keep), files));
}

/** Saves the clip's analytics once the browser has uploaded the new files; the team reviews them next. */
export async function saveAnalyticsAction(submissionId: string, keep: string[], added: { key: string; name: string }[], note: string): Promise<ActionResult> {
  const viewer = await member();
  return attempt(async () => {
    const files = (Array.isArray(added) ? added : []).slice(0, 20).map((a) => ({ key: String(a?.key ?? ""), name: String(a?.name ?? "") }));
    await saveAnalyticsReport(viewer.id, String(submissionId), strings(keep), files, String(note ?? ""));
    return { ok: true, message: "Sent. The team will review your analytics." };
  });
}
