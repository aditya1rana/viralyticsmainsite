"use server";

import { updateTag } from "next/cache";
import { requireViewer } from "@/lib/server/auth";
import { attempt, UserError, type ActionResult } from "@/lib/server/result";
import { disconnectAccount, refreshAccount, setAccountDetails, startConnection, verifyAccount } from "@/lib/server/accounts";
import { joinCampaign, requestPayout, submitClip } from "@/lib/server/clipper";
import { money } from "@/lib/format";
import { isAudience, isConnectable, isNiche } from "@/lib/platforms";
import { CAMPAIGNS_TAG } from "@/lib/server/campaigns";

const member = async () => {
  const viewer = await requireViewer();
  if (!viewer.isMember) throw new UserError("Join the Viralytics Discord first, then sign in again.");
  return viewer;
};

export async function connectAccountAction(_: unknown, form: FormData): Promise<ActionResult<{ accountId: string; code: string; handle: string }>> {
  return attempt(async () => {
    const viewer = await requireViewer();
    const platform = String(form.get("platform") ?? "");
    if (!isConnectable(platform)) throw new UserError("Pick Instagram, TikTok or YouTube.");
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
    return outcome.verified ? { ok: true, message: "Verified. You can take the code out of your bio now." } : { ok: false, error: outcome.reason };
  });
}

export async function refreshAccountAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await requireViewer();
    await refreshAccount(String(form.get("accountId") ?? ""), viewer.id);
    return { ok: true, message: "Follower count updated." };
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

export async function submitClipAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const viewer = await member();
    const campaignId = String(form.get("campaignId") ?? "");
    const result = await submitClip(viewer.id, campaignId, String(form.get("url") ?? ""));
    updateTag(`campaign:${campaignId}`);
    updateTag(CAMPAIGNS_TAG);
    return {
      ok: true,
      message: `Submitted (#${result.shortId}) from @${result.account}. It's waiting for review.`,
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
