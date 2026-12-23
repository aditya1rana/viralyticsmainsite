"use client";

import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ExternalLink, Heart, Pencil, Play, X } from "lucide-react";
import { clipViewsAction, reviewClipsAction } from "@/app/actions/admin";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ClipThumb } from "@/components/earn/ClipThumb";
import { Result, Submit } from "@/components/app/ui";
import { smallButton } from "./ActionButton";
import { RejectWithReason } from "./RejectWithReason";
import { SyncClipButton } from "./ViewSync";
import { compact, money } from "@/lib/format";
import type { PlatformKey } from "@/lib/platforms";

export type ClipRow = {
  id: string;
  shortId: string;
  platform: PlatformKey;
  url: string;
  thumbnailUrl: string | null;
  status: string;
  views: number;
  /** Views gained after the campaign stopped being live: shown, never paid. */
  uncounted: number;
  likes: number;
  notes: string | null;
  reviewNote: string | null;
  creatorHandle: string | null;
  createdAt: string;
  when: string;
  user: { id: string; name: string; avatarUrl: string | null };
  campaign: { id: string; name: string; earn: number; currency: string };
};

/** Views and likes, editable by staff when the automatic count is wrong or the scraper can't reach the video. */
function Views({ c }: { c: ClipRow }) {
  const [editing, setEditing] = useState(false);
  const [state, action] = useActionState(async (prev: Awaited<ReturnType<typeof clipViewsAction>> | null, form: FormData) => {
    const result = await clipViewsAction(prev, form);
    if (result.ok) setEditing(false);
    return result;
  }, null);
  if (!editing) {
    return (
      <div>
        <div className="flex items-center justify-between gap-1">
          <p className="min-w-0 flex-1">
            <span className="display text-[1.75rem] leading-none tabular-nums text-bone">{compact(c.views)}</span>
            <span className="ml-1.5 text-[0.9rem] text-mute max-[359px]:sr-only">views</span>
          </p>
          <SyncClipButton campaignId={c.campaign.id} id={c.id} />
          <button type="button" onClick={() => setEditing(true)} className="grid h-9 w-9 place-items-center rounded-full text-dim transition-colors hover:bg-bone/5 hover:text-bone pointer-coarse:h-11 pointer-coarse:w-11" title="Edit views and likes">
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">Edit views and likes</span>
          </button>
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-[0.9rem] text-mute">
          <Heart className="h-3.5 w-3.5" aria-hidden />
          <span className="tabular-nums">{compact(c.likes)}</span>
          <span className="sr-only">likes</span>
        </p>
        {c.uncounted > 0 && <p className="mt-1 text-[0.875rem] text-dim">{compact(c.uncounted)} more after the campaign stopped, not paid</p>}
      </div>
    );
  }
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={c.id} />
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[0.875rem] text-mute">
          {c.uncounted > 0 ? "Views that pay" : "Views"}
          <input name="views" defaultValue={c.views} inputMode="numeric" className="field mt-1 !h-11 !px-3" autoFocus />
        </label>
        <label className="text-[0.875rem] text-mute">
          Likes
          <input name="likes" defaultValue={c.likes} inputMode="numeric" className="field mt-1 !h-11 !px-3" />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <Submit className={smallButton} variant="light">
          Save
        </Submit>
        <button type="button" onClick={() => setEditing(false)} className="h-9 px-3 text-[0.9rem] text-mute hover:text-bone pointer-coarse:h-11">
          Cancel
        </button>
      </div>
      {state && !state.ok && <p role="alert" className="text-[0.875rem] text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}

/** Approve or reject this one clip without selecting it. Rejecting asks for a reason the clipper sees. */
function QuickReview({ c }: { c: ClipRow }) {
  const [state, action] = useActionState(reviewClipsAction, null);
  return (
    <div className="grid grid-cols-2 gap-2">
      {c.status !== "APPROVED" && (
        <form action={action} className={c.status === "REJECTED" ? "col-span-full" : ""}>
          <input type="hidden" name="id" value={c.id} />
          <Submit name="decision" value="APPROVED" variant="primary" className="!h-10 w-full !px-3 !text-[0.9rem] pointer-coarse:!h-11">
            <Check className="h-4 w-4" aria-hidden /> Approve
          </Submit>
        </form>
      )}
      {c.status !== "REJECTED" && (
        <RejectWithReason
          action={reviewClipsAction}
          fields={{ id: c.id, decision: "REJECTED" }}
          wide
          className={c.status === "APPROVED" ? "col-span-full" : ""}
          label={
            <>
              <X className="h-4 w-4" aria-hidden /> Reject
            </>
          }
        />
      )}
      {c.status !== "APPROVED" && (
        <RejectWithReason
          action={reviewClipsAction}
          fields={{ id: c.id, decision: "APPROVED" }}
          wide
          tone="go"
          className="col-span-full"
          placeholder="Note for the clipper (optional)"
          label="Approve with a note"
        />
      )}
      {state && !state.ok && <p role="alert" className="col-span-full text-[0.875rem] text-[#ff9a80]">{state.error}</p>}
    </div>
  );
}

function ClipCard({ c, selected, onToggle, showCampaign }: { c: ClipRow; selected: boolean; onToggle: () => void; showCampaign: boolean }) {
  return (
    // On phones the picture sits beside the facts, so a clip takes a third of the screen, not all of it.
    <motion.li
      layout="position"
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="grid grid-cols-[112px_minmax(0,1fr)] content-start gap-x-4 border-b border-line pb-6 min-[620px]:flex min-[620px]:flex-col min-[620px]:gap-4 min-[620px]:border-b-0 min-[620px]:pb-0"
    >
      <div className={`relative aspect-[3/4] w-full self-start overflow-hidden rounded-[14px] outline-2 outline-offset-2 transition-[outline-color] duration-200 min-[620px]:aspect-[4/5] ${selected ? "outline-signal" : "outline-transparent"}`}>
        <a href={c.url} target="_blank" rel="noopener noreferrer" className="group absolute inset-0" aria-label={`Watch clip ${c.shortId} on ${c.platform.toLowerCase().replace(/_/g, " ")}`}>
          <span className="absolute inset-0 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]">
            <ClipThumb src={c.thumbnailUrl} platform={c.platform} />
          </span>
          <span className="absolute inset-0 bg-gradient-to-b from-ink/55 via-transparent to-transparent" aria-hidden />
          <span aria-hidden className="absolute inset-0 grid place-items-center bg-ink/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="flex flex-col items-center gap-2 text-[0.9375rem] text-bone">
              <Play className="h-8 w-8 fill-current" />
              <span className="inline-flex items-center gap-1.5">
                Watch <ExternalLink className="h-3.5 w-3.5" />
              </span>
            </span>
          </span>
        </a>
        {/* The whole corner is the tick's tap area. */}
        <label className="absolute left-0 top-0 grid h-12 w-12 cursor-pointer place-items-center">
          <input type="checkbox" aria-label={`Select clip ${c.shortId}`} checked={selected} onChange={onToggle} className="!bg-ink/60 checked:!bg-signal" />
        </label>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <Views c={c} />
        <p className="-mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <StatusPill status={c.status} />
          {c.status === "APPROVED" && (
            <span className="text-[0.9rem] tabular-nums text-bone" title="Earns at the campaign's rate">
              Earns {money(c.campaign.earn, c.campaign.currency, { cents: true })}
            </span>
          )}
          <span className="text-[0.9rem] tabular-nums text-mute">{c.when}</span>
        </p>
        <div className="min-w-0">
          <a href={`/admin/users/${c.user.id}`} className="flex min-w-0 items-center gap-2.5 text-[0.9688rem] text-bone transition-colors hover:text-signal">
            <Avatar src={c.user.avatarUrl} name={c.user.name} size={24} />
            <span className="truncate">{c.user.name}</span>
          </a>
          <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[0.875rem] text-dim">
            <PlatformGlyph platform={c.platform} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {c.creatorHandle ? `@${c.creatorHandle}` : "Account unknown"}, #{c.shortId}
            </span>
          </p>
          {showCampaign && <p className="mt-0.5 truncate text-[0.875rem] text-dim">{c.campaign.name}</p>}
        </div>
        {c.notes && <p className="border-l-2 border-flare pl-3 text-[0.9rem] leading-snug text-flare">{c.notes}</p>}
        {c.reviewNote && (
          <p className="line-clamp-2 text-[0.9rem] leading-snug text-dim" title={c.reviewNote}>
            Note: {c.reviewNote}
          </p>
        )}
        <div className="mt-auto pt-1">
          <QuickReview c={c} />
        </div>
      </div>
    </motion.li>
  );
}

/** The four decisions for every ticked clip, with the reason the clipper sees. */
function Decide({ disabled = false }: { disabled?: boolean }) {
  return (
    <>
      <input name="note" placeholder="Reason for the clipper (optional)" aria-label="Reason for the clipper" disabled={disabled} className="field !h-11 min-w-[11rem] flex-1 disabled:opacity-60" />
      <div className="grid w-full grid-cols-2 gap-2 min-[480px]:flex sm:w-auto [&>button]:!h-11 [&>button]:!px-4 min-[480px]:[&>button]:flex-1 sm:[&>button]:flex-none">
        <Submit name="decision" value="APPROVED" variant="primary" disabled={disabled}>
          Approve
        </Submit>
        <Submit name="decision" value="REJECTED" variant="danger" disabled={disabled}>
          Reject
        </Submit>
        <Submit name="decision" value="FLAGGED" variant="ghost" disabled={disabled}>
          Flag
        </Submit>
        <Submit name="decision" value="PENDING" variant="ghost" disabled={disabled}>
          Reset
        </Submit>
      </div>
    </>
  );
}

/**
 * Clips with their own frame, views and quick approve or reject. The line above the clips reviews every ticked
 * one at once, with an optional note; while clips are ticked the same controls follow at the foot of the screen.
 */
export function ClipGrid({ rows, showCampaign = true }: { rows: ClipRow[]; showCampaign?: boolean }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [state, action] = useActionState(reviewClipsAction, null);
  // Clips that have left the list (reviewed, filtered out) don't stay picked.
  const picked = rows.filter((r) => selected.has(r.id)).map((r) => r.id);
  const all = rows.length > 0 && picked.length === rows.length;
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const review = async (f: FormData) => {
    await action(f);
    setSelected(new Set());
  };

  if (!rows.length) return <p className="border-t border-line py-10 text-mute">No clips match these filters.</p>;
  return (
    <div>
      <form action={review} className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pb-7 pt-1">
        {picked.map((id) => (
          <input key={id} type="hidden" name="id" value={id} />
        ))}
        <label className="flex min-h-11 items-center gap-3 text-[0.9688rem] text-mute">
          <input type="checkbox" checked={all} onChange={() => setSelected(all ? new Set() : new Set(rows.map((r) => r.id)))} />
          {picked.length ? `${picked.length} selected` : "Select all on this page"}
        </label>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 max-sm:basis-full lg:justify-end lg:[&>input]:max-w-[20rem]">
          <Decide disabled={!picked.length} />
        </div>
        <div className="basis-full empty:hidden [&>p]:!mt-0">
          <Result state={state} />
        </div>
      </form>

      <ul data-dm className="dm-list grid grid-cols-1 gap-x-6 gap-y-6 min-[620px]:grid-cols-2 min-[620px]:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence initial={false} mode="popLayout">
          {rows.map((c) => (
            <ClipCard key={c.id} c={c} selected={selected.has(c.id)} onToggle={() => toggle(c.id)} showCampaign={showCampaign} />
          ))}
        </AnimatePresence>
      </ul>

      <AnimatePresence>
        {picked.length > 0 && (
          <motion.form
            action={review}
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="sticky bottom-[calc(var(--tabbar)+10px)] z-20 mt-6 flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-[18px] bg-panel-3 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.6)] sm:pl-5"
          >
            {picked.map((id) => (
              <input key={id} type="hidden" name="id" value={id} />
            ))}
            <p className="flex items-center gap-1 text-bone" aria-live="polite">
              <span className="tabular-nums">{picked.length} selected</span>
              <button type="button" onClick={() => setSelected(new Set())} className="grid h-11 w-11 place-items-center rounded-full text-mute hover:text-bone" aria-label="Clear the selection">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </p>
            <Decide />
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
