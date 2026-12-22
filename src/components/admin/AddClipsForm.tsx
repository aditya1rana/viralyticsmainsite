"use client";

import { useState } from "react";
import { addClipAction } from "@/app/actions/admin";
import { Result, Submit, useKeptForm } from "@/components/app/ui";
import { platformInfo } from "@/lib/platforms";
import type { CampaignClipper } from "@/lib/server/admin";
import { Field } from "./CampaignQuickEdit";

/**
 * Staff adding clips on a clipper's behalf: pick someone in the campaign (or anyone by Discord id or
 * username), paste one link or many, and choose whether they go in approved. The clipper-side checks
 * (who posted it, clip limits) don't apply here.
 */
export function AddClipsForm({ campaignId, clippers }: { campaignId: string; clippers: CampaignClipper[] }) {
  const { state, pending, form } = useKeptForm(addClipAction, { resetOnSuccess: true });
  const [who, setWho] = useState(clippers.length ? "" : "other");
  const picked = clippers.find((c) => c.id === who);
  return (
    <form {...form}>
      <input type="hidden" name="campaignId" value={campaignId} />
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Field label="Clipper">
            <select name="clipper" required value={who} onChange={(e) => setWho(e.target.value)} className="field">
              {clippers.length > 0 && (
                <option value="" disabled>
                  Pick someone in this campaign
                </option>
              )}
              {clippers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (@{c.username})
                </option>
              ))}
              <option value="other">Someone else…</option>
            </select>
          </Field>
          {who === "other" && (
            <Field label="Their Discord user id or username">
              <input name="clipperOther" required placeholder="712345678901234567" className="field" autoComplete="off" />
            </Field>
          )}
          {picked && (
            <p className="text-[0.9375rem] text-mute">
              {picked.accounts.length
                ? `Accounts in this campaign: ${picked.accounts.map((a) => `${platformInfo[a.platform].short} @${a.handle}`).join(", ")}`
                : "No accounts connected to this campaign. Clips are still credited to them."}
            </p>
          )}
          <div className="fgrid grid-cols-2 gap-x-4 sm:grid-cols-3 [&>:first-child]:col-span-2 sm:[&>:first-child]:col-span-1">
            <Field label="Status">
              <select name="status" defaultValue="APPROVED" className="field">
                <option value="APPROVED">Approved</option>
                <option value="PENDING">For review</option>
              </select>
            </Field>
            <Field label="Views" hint="One link only">
              <input name="views" inputMode="numeric" placeholder="0" className="field" />
            </Field>
            <Field label="Likes" hint="One link only">
              <input name="likes" inputMode="numeric" placeholder="0" className="field" />
            </Field>
          </div>
        </div>
        <Field label="Video links" hint="One per line, up to 50">
          <textarea
            name="urls"
            required
            rows={7}
            placeholder={"https://www.tiktok.com/@name/video/...\nhttps://www.instagram.com/reel/..."}
            className="field !h-auto min-h-48 py-3"
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 break-words">
          <Result state={state} />
        </div>
        <Submit pendingText="Adding" pending={pending} className="!h-12 !px-6">
          Add clips
        </Submit>
      </div>
    </form>
  );
}
