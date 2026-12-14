"use client";

import { useActionState, useState } from "react";
import { Check, ExternalLink, Eye, Heart, Pencil, X } from "lucide-react";
import { clipViewsAction, reviewClipsAction } from "@/app/actions/admin";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { Result, Submit } from "@/components/app/ui";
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

/** The platform's thumbnail, or the platform mark when there is none or the link has expired. */
function Thumb({ c }: { c: ClipRow }) {
  const [broken, setBroken] = useState(false);
  if (!c.thumbnailUrl || broken) {
    return (
      <span className="absolute inset-0 grid place-items-center bg-panel-3 text-dim">
        <PlatformGlyph platform={c.platform} className="h-10 w-10" />
      </span>
    );
  }
  return (
    // Platform CDN thumbnails come from many hosts and expire; next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={c.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover" />
  );
}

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
      <div className="flex items-end justify-between gap-2">
        <p>
          <span className="display text-[1.6rem] leading-none text-bone">{compact(c.views)}</span>
          <span className="ml-1.5 text-[0.85rem] text-mute">views</span>
          {c.uncounted > 0 && <span className="mt-1 block text-[0.75rem] text-dim">+{compact(c.uncounted)} after the campaign stopped, not paid</span>}
        </p>
        <span className="flex items-center gap-2.5 text-[0.85rem] text-mute">
          <span className="inline-flex items-center gap-1" title="Likes">
            <Heart className="h-3.5 w-3.5" aria-hidden /> {compact(c.likes)}
          </span>
          <SyncClipButton campaignId={c.campaign.id} id={c.id} />
          <button type="button" onClick={() => setEditing(true)} className="grid h-7 w-7 place-items-center rounded-full text-dim hover:bg-bone/5 hover:text-bone" title="Edit views and likes">
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">Edit views and likes</span>
          </button>
        </span>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={c.id} />
      <div className="grid grid-cols-2 gap-2">
        <label className="label text-dim">
          {c.uncounted > 0 ? "Views that pay" : "Views"}
          <input name="views" defaultValue={c.views} inputMode="numeric" className="field mt-1 !h-9 !px-2.5 !text-[0.875rem]" autoFocus />
        </label>
        <label className="label text-dim">
          Likes
          <input name="likes" defaultValue={c.likes} inputMode="numeric" className="field mt-1 !h-9 !px-2.5 !text-[0.875rem]" />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <Submit className="!h-8 !px-3 !text-[0.8125rem]" variant="light">
          Save
        </Submit>
        <button type="button" onClick={() => setEditing(false)} className="label px-1 text-mute hover:text-bone">
          Cancel
        </button>
      </div>
      {state && !state.ok && <p className="label text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}

/** Approve or reject this one clip without selecting it. Rejecting asks for a reason the clipper sees. */
function QuickReview({ c }: { c: ClipRow }) {
  const [state, action] = useActionState(reviewClipsAction, null);
  return (
    <div className="grid grid-cols-2 gap-2">
      <form action={action}>
        <input type="hidden" name="id" value={c.id} />
        <Submit name="decision" value="APPROVED" variant="primary" className="!h-9 w-full !text-[0.875rem]" disabled={c.status === "APPROVED"}>
          <Check className="h-4 w-4" aria-hidden /> Approve
        </Submit>
      </form>
      {c.status === "REJECTED" ? (
        <span className="inline-flex h-9 items-center justify-center rounded-full border border-line text-[0.875rem] text-dim">Rejected</span>
      ) : (
        <RejectWithReason
          action={reviewClipsAction}
          fields={{ id: c.id, decision: "REJECTED" }}
          wide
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
          className="col-span-full !h-7 !text-[0.8125rem]"
          placeholder="Note for the clipper (optional)"
          label="Approve with a note"
        />
      )}
      {state && !state.ok && <p className="label col-span-full text-[#ff9a80]">{state.error}</p>}
    </div>
  );
}

function ClipCard({ c, selected, onToggle, showCampaign }: { c: ClipRow; selected: boolean; onToggle: () => void; showCampaign: boolean }) {
  return (
    <li className={`flex flex-col overflow-hidden rounded-[20px] border bg-panel transition-colors ${selected ? "border-signal/60 bg-signal/[0.04]" : "border-line hover:border-line-2"}`}>
      <div className="relative aspect-[4/5] bg-panel-2">
        <a href={c.url} target="_blank" rel="noopener noreferrer" className="group absolute inset-0" aria-label={`Open clip ${c.shortId} on ${c.platform}`}>
          <Thumb c={c} />
          <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-ink/40" aria-hidden />
          <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-bone">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/60 px-2.5 py-1 text-[0.8rem] backdrop-blur-md">
              <PlatformGlyph platform={c.platform} className="h-3.5 w-3.5" />
              <span className="mono">#{c.shortId}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-ink/60 px-2.5 py-1 text-[0.8rem] opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Eye className="h-3.5 w-3.5" aria-hidden /> Watch <ExternalLink className="h-3 w-3" aria-hidden />
            </span>
          </span>
        </a>
        <label className="absolute left-3 top-3 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-ink/60 backdrop-blur-md">
          <input type="checkbox" aria-label={`Select clip ${c.shortId}`} checked={selected} onChange={onToggle} className="h-4 w-4 accent-[var(--signal)]" />
        </label>
        <span className="absolute right-3 top-3">
          <StatusPill status={c.status} />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <Views c={c} />
        <div className="flex items-center justify-between gap-2 text-[0.85rem]">
          <a href={`/admin/users/${c.user.id}`} className="flex min-w-0 items-center gap-2 text-bone hover:text-signal">
            <Avatar src={c.user.avatarUrl} name={c.user.name} size={24} />
            <span className="truncate">{c.user.name}</span>
          </a>
          <span className="shrink-0 tabular-nums text-mute" title="Earns at the campaign's rate">
            {c.status === "APPROVED" ? money(c.campaign.earn, c.campaign.currency, { cents: true }) : c.when}
          </span>
        </div>
        <p className="label -mt-1.5 truncate text-dim">
          {c.creatorHandle ? `@${c.creatorHandle}` : "Account unknown"}
          {c.status === "APPROVED" ? ` · ${c.when}` : ""}
          {showCampaign ? ` · ${c.campaign.name}` : ""}
        </p>
        {c.notes && <p className="label rounded-xl bg-flare/10 px-2.5 py-1.5 text-flare">{c.notes}</p>}
        {c.reviewNote && (
          <p className="label line-clamp-2 text-dim" title={c.reviewNote}>
            Note: {c.reviewNote}
          </p>
        )}
        <div className="mt-auto">
          <QuickReview c={c} />
        </div>
      </div>
    </li>
  );
}

/**
 * Clips as cards with their thumbnail, views and quick approve or reject. Selecting cards enables
 * the bar above, which reviews the whole selection at once with an optional note.
 */
export function ClipGrid({ rows, showCampaign = true }: { rows: ClipRow[]; showCampaign?: boolean }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [state, action] = useActionState(reviewClipsAction, null);
  const all = rows.length > 0 && selected.size === rows.length;
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div>
      <form
        action={async (f) => {
          await action(f);
          setSelected(new Set());
        }}
        className={`sticky top-0 z-10 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-2.5 transition-colors ${
          selected.size ? "border-signal/40 bg-ink/95 backdrop-blur" : "border-line bg-panel"
        }`}
      >
        {[...selected].map((id) => (
          <input key={id} type="hidden" name="id" value={id} />
        ))}
        <label className="label flex items-center gap-2 px-2 text-mute">
          <input type="checkbox" checked={all} onChange={() => setSelected(all ? new Set() : new Set(rows.map((r) => r.id)))} className="h-4 w-4 accent-[var(--signal)]" />
          {selected.size ? `${selected.size} selected` : "Select all on this page"}
        </label>
        <span className="flex-1" />
        <input name="note" placeholder="Reason for the clipper (optional)" className="field !h-9 !w-56 !text-[0.8125rem]" disabled={!selected.size} />
        <Submit name="decision" value="APPROVED" variant="primary" className="!h-9 !text-[0.875rem]" disabled={!selected.size}>
          Approve
        </Submit>
        <Submit name="decision" value="REJECTED" variant="danger" className="!h-9 !text-[0.875rem]" disabled={!selected.size}>
          Reject
        </Submit>
        <Submit name="decision" value="FLAGGED" variant="ghost" className="!h-9 !text-[0.875rem]" disabled={!selected.size}>
          Flag
        </Submit>
        <Submit name="decision" value="PENDING" variant="ghost" className="!h-9 !text-[0.875rem]" disabled={!selected.size}>
          Reset
        </Submit>
      </form>
      <Result state={state} />

      {rows.length ? (
        <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {rows.map((c) => (
            <ClipCard key={c.id} c={c} selected={selected.has(c.id)} onToggle={() => toggle(c.id)} showCampaign={showCampaign} />
          ))}
        </ul>
      ) : (
        <p className="rounded-[18px] border border-dashed border-line-2 px-6 py-12 text-center text-mute">No clips match these filters.</p>
      )}
    </div>
  );
}
