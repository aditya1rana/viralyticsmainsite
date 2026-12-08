"use client";

import { useActionState, useState } from "react";
import { ExternalLink, Pencil } from "lucide-react";
import { clipViewsAction, reviewClipsAction } from "@/app/actions/admin";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { Result, Submit } from "@/components/app/ui";
import { compact, money } from "@/lib/format";
import type { PlatformKey } from "@/lib/platforms";

export type ClipRow = {
  id: string;
  shortId: string;
  platform: PlatformKey;
  url: string;
  status: string;
  views: number;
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
  const [saved, setSaved] = useState(false);
  const [state, action] = useActionState(async (prev: Awaited<ReturnType<typeof clipViewsAction>> | null, form: FormData) => {
    const result = await clipViewsAction(prev, form);
    if (result.ok) {
      setEditing(false);
      setSaved(true);
    }
    return result;
  }, null);
  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setSaved(false);
          setEditing(true);
        }}
        className="group inline-flex items-center gap-1.5 tabular-nums text-bone"
        title="Edit views and likes"
      >
        {compact(c.views)}
        <Pencil className="h-3.5 w-3.5 text-dim group-hover:text-bone" aria-hidden />
        <span className="sr-only">Edit views</span>
        {saved && <span className="label text-signal">Saved</span>}
      </button>
    );
  }
  return (
    <form action={action} className="ml-auto flex w-max flex-wrap items-center justify-end gap-1.5">
      <input type="hidden" name="id" value={c.id} />
      <label className="label text-dim">
        Views
        <input name="views" defaultValue={c.views} inputMode="numeric" className="field ml-1.5 !h-8 !w-24 !px-2 text-right !text-[0.8125rem]" autoFocus />
      </label>
      <label className="label text-dim">
        Likes
        <input name="likes" defaultValue={c.likes} inputMode="numeric" className="field ml-1.5 !h-8 !w-20 !px-2 text-right !text-[0.8125rem]" />
      </label>
      <Submit className="!h-8 !px-3 !text-[0.8125rem]" variant="light">
        Save
      </Submit>
      <button type="button" onClick={() => setEditing(false)} className="label px-1 text-mute hover:text-bone">
        Cancel
      </button>
      {state && !state.ok && <span className="label basis-full text-right text-[#ff9a80]">{state.error}</span>}
    </form>
  );
}

/** All clips with bulk review. Selecting rows enables approve, reject and flag for the whole selection. */
export function ClipsTable({ rows, showCampaign = true }: { rows: ClipRow[]; showCampaign?: boolean }) {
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
        className={`sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-2.5 transition-colors ${
          selected.size ? "border-signal/40 bg-ink/95 backdrop-blur" : "border-line bg-panel"
        }`}
      >
        {[...selected].map((id) => (
          <input key={id} type="hidden" name="id" value={id} />
        ))}
        <span className="label px-2 text-mute">{selected.size ? `${selected.size} selected` : "Select clips to review them together"}</span>
        <span className="flex-1" />
        <input name="note" placeholder="Note for the clipper (optional)" className="field !h-9 !w-56 !text-[0.8125rem]" disabled={!selected.size} />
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

      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th className="w-10">
                <input type="checkbox" aria-label="Select all" checked={all} onChange={() => setSelected(all ? new Set() : new Set(rows.map((r) => r.id)))} className="h-4 w-4 accent-[var(--signal)]" />
              </th>
              <th>Clip</th>
              <th>Clipper</th>
              {showCampaign && <th>Campaign</th>}
              <th>Status</th>
              <th className="text-right">Views</th>
              <th className="text-right">Earns</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className={selected.has(c.id) ? "bg-signal/[0.05]" : ""}>
                <td>
                  <input type="checkbox" aria-label={`Select clip ${c.shortId}`} checked={selected.has(c.id)} onChange={() => toggle(c.id)} className="h-4 w-4 accent-[var(--signal)]" />
                </td>
                <td>
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 text-bone">
                    <PlatformGlyph platform={c.platform} />
                    <span className="mono text-[0.8rem] text-mute group-hover:text-bone">#{c.shortId}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-dim group-hover:text-bone" aria-hidden />
                  </a>
                  <span className="label mt-0.5 block text-dim">
                    {c.when}
                    {c.creatorHandle ? ` by @${c.creatorHandle}` : ""}
                  </span>
                  {c.notes && <span className="label mt-1 block max-w-[18rem] text-flare">{c.notes}</span>}
                </td>
                <td>
                  <a href={`/admin/users/${c.user.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                    <Avatar src={c.user.avatarUrl} name={c.user.name} size={26} />
                    <span className="max-w-[9rem] truncate">{c.user.name}</span>
                  </a>
                </td>
                {showCampaign && <td className="max-w-[12rem] truncate text-mute">{c.campaign.name}</td>}
                <td>
                  <StatusPill status={c.status} />
                  {c.reviewNote && <span className="label mt-1 block max-w-[14rem] truncate text-dim" title={c.reviewNote}>{c.reviewNote}</span>}
                </td>
                <td className="text-right">
                  <Views c={c} />
                </td>
                <td className="text-right tabular-nums text-mute">{c.status === "APPROVED" ? money(c.campaign.earn, c.campaign.currency, { cents: true }) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="px-5 py-12 text-center text-mute">No clips match these filters.</p>}
      </div>
    </div>
  );
}
