"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { joinCampaignAction, submitClipAction } from "@/app/actions/clipper";
import { BrandTile, PlatformGlyph, Pill } from "@/components/earn/bits";
import { Check, CircleAlert, ClipboardPaste } from "lucide-react";
import { compact, money } from "@/lib/format";
import { platformInfo, type PlatformKey } from "@/lib/platforms";
import { parseVideoUrl } from "@/lib/videoUrl";
import { Result, Submit, useKeptForm } from "./ui";
import { MAX_CLIPS_PER_PASTE, splitLinks, type SubmitClipsData } from "@/lib/clips";
import type { ActionResult } from "@/lib/server/result";
import type { SubmitTarget } from "@/lib/server/clipper";

type LinkCheck = { url: string; platform: PlatformKey | null; error: string | null };

/**
 * What can be told about a link before it's sent: whether it's a video link, on a platform this
 * campaign takes, from a platform the clipper has an account here on. Who posted it is only known
 * once the server looks it up.
 */
function checkLinks(urls: string[], target: SubmitTarget | null, serverErrors: Map<string, string>): LinkCheck[] {
  const seen = new Set<string>();
  return urls.map((url) => {
    const parsed = parseVideoUrl(url);
    if (!parsed.ok) return { url, platform: null, error: parsed.error };
    const platform = parsed.platform;
    const short = platformInfo[platform].short;
    if (seen.has(parsed.normalizedUrl)) return { url, platform, error: "This link is in the list twice." };
    seen.add(parsed.normalizedUrl);
    if (target?.platforms.length && !target.platforms.includes(platform)) {
      return { url, platform, error: `This campaign takes ${target.platforms.map((p) => platformInfo[p].short).join(", ")} clips only.` };
    }
    if (target && !target.accounts.some((a) => a.platform === platform)) {
      return { url, platform, error: `You don't have ${target.requireAccounts ? "an approved" : "a verified"} ${short} account in this campaign.` };
    }
    return { url, platform, error: serverErrors.get(url) ?? null };
  });
}

function payLine(t: SubmitTarget) {
  const parts = [];
  if (t.cpm > 0) parts.push(`${money(t.cpm, t.currency, { cents: true })} per 1K views`);
  if (t.payPerApproved > 0) parts.push(`${money(t.payPerApproved, t.currency, { cents: true })} per approved clip`);
  if (t.minViews > 0) parts.push(`paid from ${compact(t.minViews)} views`);
  return parts.join(", ");
}

/** Fills the box from the clipboard in one tap. Browsers that won't share it leave typing and pasting as before. */
function PasteButton({ onPaste }: { onPaste: (text: string) => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        navigator.clipboard
          ?.readText()
          .then((t) => t.trim() && onPaste(t.trim()))
          .catch(() => {});
      }}
      className="hit inline-flex items-center gap-1.5 text-signal hover:text-ember"
    >
      <ClipboardPaste className="h-4 w-4" aria-hidden /> Paste
    </button>
  );
}

/** One campaign in the picker: who it's for, where it takes clips and what it pays. */
function TargetCard({ t, chosen, onPick, single }: { t: SubmitTarget; chosen: boolean; onPick?: () => void; single: boolean }) {
  return (
    <label
      className={`flex items-center gap-3 border-b border-line py-3.5 transition-colors ${chosen ? "[&_.font-medium]:text-signal" : "cursor-pointer hover:border-bone/30"} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal`}
    >
      {single ? (
        <input type="hidden" name="campaignId" value={t.id} />
      ) : (
        <input type="radio" name="campaignId" value={t.id} checked={chosen} onChange={onPick} required className="sr-only" />
      )}
      <BrandTile name={t.brandName || t.name} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-bone">{t.name}</span>
        <span className="block truncate text-[0.8rem] text-mute">{payLine(t) || "Pay is in the brief"}</span>
      </span>
      {t.platforms.length > 0 && (
        <span className="flex shrink-0 gap-1.5 text-mute" aria-label={`Takes ${t.platforms.map((p) => platformInfo[p].label).join(", ")}`}>
          {t.platforms.map((p) => (
            <PlatformGlyph key={p} platform={p} className="h-3.5 w-3.5" />
          ))}
        </span>
      )}
    </label>
  );
}

/**
 * Clip submission for one campaign or a choice of them. The chosen campaign's platforms and the
 * accounts clips are taken from are shown up front, and each pasted link is checked as it's typed.
 * After a send, links that didn't go in stay in the box with the server's reasons beside them.
 */
export function SubmitClipForm({ targets, fixed = false }: { targets: SubmitTarget[]; fixed?: boolean }) {
  const [text, setText] = useState("");
  const [chosenId, setChosenId] = useState(targets.length === 1 ? targets[0].id : "");
  const [serverErrors, setServerErrors] = useState<Map<string, string>>(new Map());
  const { state, pending, form } = useKeptForm(async (prev: ActionResult<SubmitClipsData> | null, data: FormData) => {
    const r = await submitClipAction(prev, data);
    // Only the links that didn't go in stay, each with the reason the server gave.
    if (r.data) {
      setText(r.data.failed.map((f) => f.url).join("\n"));
      setServerErrors(new Map(r.data.failed.map((f) => [f.url, f.error])));
    }
    return r;
  });
  const target = targets.find((t) => t.id === chosenId) ?? null;
  const urls = splitLinks(text);
  const tooMany = urls.length > MAX_CLIPS_PER_PASTE;
  const checks = checkLinks(urls.slice(0, MAX_CLIPS_PER_PASTE), target, serverErrors);
  const ready = checks.filter((c) => !c.error).length;
  const toFix = checks.length - ready;
  const single = targets.length === 1;

  return (
    <form {...form} className="space-y-5">
      {fixed && single ? (
        <input type="hidden" name="campaignId" value={targets[0].id} />
      ) : (
        <fieldset className="min-w-0">
          <legend className="label mb-2 text-mute">{single ? "Campaign" : "Choose a campaign"}</legend>
          <div className="max-h-[17rem] space-y-2 overflow-y-auto [scrollbar-color:var(--color-line-2)_transparent] [scrollbar-width:thin]">
            {targets.map((t) => (
              <TargetCard key={t.id} t={t} chosen={t.id === chosenId} single={single} onPick={() => setChosenId(t.id)} />
            ))}
          </div>
        </fieldset>
      )}

      {target && (
        <div>
          <p className="mb-2 text-[0.9375rem] text-mute">Post from</p>
          {target.accounts.length ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {target.accounts.map((a) => (
                <li key={a.id} className="inline-flex max-w-full items-center gap-2 text-bone">
                  <PlatformGlyph platform={a.platform} className="h-4 w-4 shrink-0 text-mute" />
                  <span className="truncate">@{a.handle}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-l-2 border-flare pl-4 text-[0.9375rem] text-mute">
              {target.requireAccounts ? "None of your accounts is approved in this campaign yet. " : "You don't have a verified account on this campaign's platforms. "}
              <Link href={target.requireAccounts ? `/app/campaigns/${target.id}` : "/app/accounts"} className="text-bone underline underline-offset-2">
                {target.requireAccounts ? "Add an account" : "Connect one"}
              </Link>
            </p>
          )}
        </div>
      )}

      <label className="block">
        <span className="mb-2 flex min-h-6 items-center justify-between gap-3 text-[0.9375rem]">
          <span className="text-mute">Video links</span>
          {urls.length > 0 ? (
            <span className={`tabular-nums ${tooMany ? "text-[#ff9a80]" : "text-dim"}`}>
              {urls.length} of {MAX_CLIPS_PER_PASTE}
            </span>
          ) : (
            <PasteButton onPaste={(t) => setText(t)} />
          )}
        </span>
        <textarea
          name="urls"
          required
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (serverErrors.size) setServerErrors(new Map());
          }}
          rows={Math.min(8, Math.max(3, text.split("\n").length))}
          placeholder="Paste your video links here, one per line"
          className="field [scrollbar-color:var(--color-line-2)_transparent] [scrollbar-width:thin]"
          autoComplete="off"
          spellCheck={false}
        />
      </label>

      {checks.length > 0 && (
        <div>
          <p className="flex items-center justify-between gap-3 border-b border-line-2 pb-2.5 text-[0.9375rem]" aria-live="polite">
            <span className="text-bone">
              {ready} ready{toFix > 0 && <span className="text-[#ff9a80]">, {toFix} to fix</span>}
            </span>
            {!target && <span className="text-dim">Choose a campaign to check them</span>}
          </p>
          <ul className="max-h-60 divide-y divide-line overflow-y-auto [scrollbar-color:var(--color-line-2)_transparent] [scrollbar-width:thin]" aria-label="Pasted links">
            {checks.map((c, i) => (
              <li key={i} className="dm-rise flex items-start gap-3 py-3 text-[0.9rem]">
                <span className={`mt-0.5 shrink-0 ${c.error ? "text-[#ff9a80]" : "text-go"}`}>
                  {c.error ? <CircleAlert className="h-4 w-4" aria-label="Needs fixing" /> : c.platform ? <PlatformGlyph platform={c.platform} className="h-4 w-4" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-bone">{c.url.replace(/^https?:\/\/(www\.)?/, "")}</span>
                  {c.error && <span className="block leading-snug text-[#ff9a80]">{c.error}</span>}
                </span>
                {!c.error && <Check className="mt-0.5 h-4 w-4 shrink-0 text-go" aria-label="Ready" />}
              </li>
            ))}
          </ul>
        </div>
      )}

      {tooMany && <p className="text-[0.85rem] text-[#ff9a80]">That&apos;s more than {MAX_CLIPS_PER_PASTE} links. Submit the first {MAX_CLIPS_PER_PASTE}, then paste the rest.</p>}

      <div className="space-y-3">
        <Submit pendingText={ready > 1 ? `Checking ${ready} links` : "Checking the link"} pending={pending} disabled={tooMany || !target || ready === 0} className="!h-12 w-full">
          {ready > 1 ? `Submit ${ready} clips` : "Submit clip"}
        </Submit>
        <p className="text-[0.875rem] text-dim">Post the clip first, then paste its link. We check who posted it before it goes in.</p>
      </div>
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
      <Submit pendingText="Joining" className="!h-12 w-full">
        Join campaign
      </Submit>
      <Result state={state} />
    </form>
  );
}

/** The reason the team gave for declining an account in this campaign. */
export function DeclineNote({ note }: { note: string }) {
  return (
    <div className="mt-4 border-l-2 border-[#ff7a5c] py-0.5 pl-4">
      <p className="text-[0.9375rem] font-medium text-[#ff9a80]">Why an account was declined</p>
      <p className="mt-1 whitespace-pre-line text-[0.9688rem] text-bone">{note}</p>
    </div>
  );
}

type JoinAccount = { id: string; platform: PlatformKey; handle: string; followers: number | null; reason: string | null; linked: string | null };

export function JoinCampaignForm({
  campaignId,
  accounts,
  manual,
  maxAccounts,
  declineNote,
}: {
  campaignId: string;
  accounts: JoinAccount[];
  manual: boolean;
  maxAccounts: number | null;
  /** Why staff declined an account here, shown under the list. */
  declineNote?: string | null;
}) {
  const [state, action] = useActionState(joinCampaignAction, null);
  const open = accounts.filter((a) => !a.reason && (!a.linked || a.linked === "REJECTED"));
  const inAlready = accounts.filter((a) => a.linked === "APPROVED" || a.linked === "PENDING").length;
  const cap = maxAccounts ?? Infinity;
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
        Pick the accounts you&apos;ll post from{maxAccounts != null ? `, up to ${maxAccounts}` : ""}. {manual ? "The team reviews each one, usually within a day." : "Eligible accounts are approved straight away."}
      </p>
      <ul className="mt-3 border-b border-line">
        {accounts.map((a) => {
          const locked = Boolean(a.reason) || a.linked === "APPROVED" || a.linked === "PENDING";
          const checked = !locked && picked.has(a.id);
          const disabled = locked || (full && !checked);
          return (
            <li key={a.id} className="border-t border-line">
              <label className={`flex min-h-14 items-center gap-3.5 py-3 transition-opacity ${disabled ? "opacity-65" : "cursor-pointer"}`}>
                <input
                  type="checkbox"
                  name="accountId"
                  value={a.id}
                  disabled={disabled}
                  checked={checked}
                  onChange={(e) => toggle(a.id, e.target.checked)}
                                  />
                <PlatformGlyph platform={a.platform} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-bone">@{a.handle}</span>
                  <span className="block text-[0.875rem] text-dim">{a.reason ?? (a.followers != null ? `${compact(a.followers)} followers` : "Verified")}</span>
                </span>
                {a.linked && <Pill tone={a.linked === "APPROVED" ? "live" : a.linked === "PENDING" ? "warn" : "bad"}>{a.linked === "APPROVED" ? "In" : a.linked === "PENDING" ? "In review" : "Declined"}</Pill>}
              </label>
            </li>
          );
        })}
      </ul>
      {declineNote && <DeclineNote note={declineNote} />}
      {open.length > 0 && maxAccounts != null && (
        <p className="mt-3 text-[0.9rem] text-dim" aria-live="polite">
          {inAlready + chosen} of {cap} accounts used{full ? ". That's the limit for this campaign." : ""}
        </p>
      )}
      {accounts.length === 0 && (
        <p className="mt-4 text-[0.9688rem] text-mute">You haven&apos;t connected any accounts yet.</p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {open.length > 0 && <Submit pendingText="Joining" disabled={chosen === 0}>{manual ? "Apply with selected" : "Join with selected"}</Submit>}
        <Link href="/app/accounts" className="hit text-[0.9375rem] text-mute hover:text-bone">
          Connect another account
        </Link>
      </div>
      <Result state={state} />
    </form>
  );
}
