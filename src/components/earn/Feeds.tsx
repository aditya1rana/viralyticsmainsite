import { compact } from "@/lib/format";
import type { LeaderRow, PublicClip } from "@/lib/server/campaigns";
import { Avatar, PlatformGlyph } from "./bits";

export function Leaderboard({ rows, empty = "No approved clips yet." }: { rows: LeaderRow[]; empty?: string }) {
  if (!rows.length) return <p className="py-10 text-center text-mute">{empty}</p>;
  const top = rows[0]?.views || 1;
  return (
    <ol className="divide-y divide-line">
      {rows.map((r, i) => (
        <li key={r.userId} className="relative flex items-center gap-4 py-3.5">
          <span className={`w-6 shrink-0 text-right tabular-nums ${i < 3 ? "text-signal" : "text-dim"}`}>{i + 1}</span>
          <Avatar src={r.avatarUrl} name={r.name} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-bone">{r.name}</p>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-panel-3">
              <div className="h-full rounded-full bg-bone/40" style={{ width: `${Math.max(4, (r.views / top) * 100)}%` }} />
            </div>
          </div>
          <p className="shrink-0 text-right">
            <span className="block tabular-nums text-bone">{compact(r.views)}</span>
            <span className="label block text-dim">
              {r.clips} clip{r.clips === 1 ? "" : "s"}
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}

export function ApprovedFeed({ clips }: { clips: PublicClip[] }) {
  if (!clips.length) return <p className="py-10 text-center text-mute">Approved clips will show up here.</p>;
  return (
    <ul className="divide-y divide-line">
      {clips.map((c) => (
        <li key={c.id} className="flex items-center gap-3.5 py-3.5">
          <Avatar src={c.avatarUrl} name={c.clipper} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-bone">
              {c.clipper} <span className="text-mute">in</span> {c.campaign}
            </p>
            <p className="label mt-0.5 flex items-center gap-2 text-dim">
              <PlatformGlyph platform={c.platform} className="h-3 w-3" />
              {c.when}
            </p>
          </div>
          <span className="shrink-0 tabular-nums text-bone">{compact(c.views)} views</span>
        </li>
      ))}
    </ul>
  );
}
