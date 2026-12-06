"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { joinCampaignAction, submitClipAction } from "@/app/actions/clipper";
import { PlatformGlyph, Pill } from "@/components/earn/bits";
import { compact } from "@/lib/format";
import type { PlatformKey } from "@/lib/platforms";
import { Result, Submit, useKeptForm } from "./ui";

export function SubmitClipForm({ campaignId, campaigns }: { campaignId?: string; campaigns?: { id: string; name: string }[] }) {
  const { state, pending, form } = useKeptForm(submitClipAction, { resetOnSuccess: true });
  return (
    <form {...form} className="space-y-3">
      {campaignId ? (
        <input type="hidden" name="campaignId" value={campaignId} />
      ) : (
        <label className="block">
          <span className="label mb-1.5 block text-mute">Campaign</span>
          <select name="campaignId" required className="field" defaultValue="">
            <option value="" disabled>
              Choose a live campaign
            </option>
            {campaigns?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block">
        <span className="label mb-1.5 block text-mute">Video link</span>
        <input name="url" type="url" inputMode="url" required placeholder="https://www.tiktok.com/@you/video/..." className="field" autoComplete="off" />
        <span className="mt-1.5 block text-[0.85rem] text-dim">
          Only clips posted from an account you&apos;ve connected and verified in{" "}
          <Link href="/app/accounts" className="text-mute underline underline-offset-2 hover:text-bone">
            your accounts
          </Link>{" "}
          are accepted.
        </span>
      </label>
      <Submit pendingText="Checking the link" pending={pending} className="w-full">
        Submit clip
      </Submit>
      <Result state={state} />
    </form>
  );
}

/** Join for campaigns that don't need connected accounts. */
export function JoinOpenForm({ campaignId }: { campaignId: string }) {
  const [state, action] = useActionState(joinCampaignAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="campaignId" value={campaignId} />
      <Submit pendingText="Joining" className="w-full">
        Join campaign
      </Submit>
      <Result state={state} />
    </form>
  );
}

type JoinAccount = { id: string; platform: PlatformKey; handle: string; followers: number | null; reason: string | null; linked: string | null };

export function JoinCampaignForm({
  campaignId,
  accounts,
  manual,
  maxAccounts,
}: {
  campaignId: string;
  accounts: JoinAccount[];
  manual: boolean;
  maxAccounts: number | null;
}) {
  const [state, action] = useActionState(joinCampaignAction, null);
  const open = accounts.filter((a) => !a.reason && (!a.linked || a.linked === "REJECTED"));
  const inAlready = accounts.filter((a) => a.linked === "APPROVED" || a.linked === "PENDING").length;
  const cap = maxAccounts ?? 10;
  const [picked, setPicked] = useState<Set<string>>(() => new Set(open.length === 1 && inAlready < cap ? [open[0].id] : []));
  // After a join the page refreshes and picked accounts become linked; count only ones still open.
  const chosen = open.filter((a) => picked.has(a.id)).length;
  const full = inAlready + chosen >= cap;
  const toggle = (id: string, on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  return (
    <form action={action}>
      <input type="hidden" name="campaignId" value={campaignId} />
      <p className="text-[0.9375rem] text-mute">
        Pick the accounts you&apos;ll post from, up to {cap}. {manual ? "The team reviews each one, usually within a day." : "Eligible accounts are approved straight away."}
      </p>
      <ul className="mt-4 space-y-2">
        {accounts.map((a) => {
          const locked = Boolean(a.reason) || a.linked === "APPROVED" || a.linked === "PENDING";
          const checked = !locked && picked.has(a.id);
          const disabled = locked || (full && !checked);
          return (
            <li key={a.id}>
              <label
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                  disabled ? "border-line opacity-70" : "cursor-pointer border-line-2 hover:border-bone/30 has-[:checked]:border-signal has-[:checked]:bg-signal/[0.06]"
                }`}
              >
                <input
                  type="checkbox"
                  name="accountId"
                  value={a.id}
                  disabled={disabled}
                  checked={checked}
                  onChange={(e) => toggle(a.id, e.target.checked)}
                  className="h-4 w-4 accent-[var(--signal)]"
                />
                <PlatformGlyph platform={a.platform} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-bone">@{a.handle}</span>
                  <span className="label block text-dim">{a.reason ?? (a.followers != null ? `${compact(a.followers)} followers` : "Verified")}</span>
                </span>
                {a.linked && <Pill tone={a.linked === "APPROVED" ? "live" : a.linked === "PENDING" ? "warn" : "bad"}>{a.linked === "APPROVED" ? "In" : a.linked === "PENDING" ? "In review" : "Declined"}</Pill>}
              </label>
            </li>
          );
        })}
      </ul>
      {open.length > 0 && (
        <p className="label mt-3 text-dim" aria-live="polite">
          {inAlready + chosen} of {cap} accounts used{full ? ". That's the limit for this campaign." : ""}
        </p>
      )}
      {accounts.length === 0 && (
        <p className="mt-4 rounded-xl border border-dashed border-line-2 px-4 py-5 text-center text-[0.9375rem] text-mute">You haven&apos;t connected any accounts yet.</p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {open.length > 0 && <Submit pendingText="Joining" disabled={chosen === 0}>{manual ? "Apply with selected" : "Join with selected"}</Submit>}
        <Link href="/app/accounts" className="text-[0.9375rem] text-mute underline-offset-4 hover:text-bone hover:underline">
          Connect another account
        </Link>
      </div>
      <Result state={state} />
    </form>
  );
}
