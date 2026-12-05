import { compact } from "@/lib/format";
import type { LeaderRow } from "@/lib/server/campaigns";
import { Avatar } from "./bits";

/** Clippers ranked by approved views. Names and view totals only: no clips, links or earnings. */
export function Leaderboard({ rows, me, empty = "No approved clips yet." }: { rows: LeaderRow[]; me?: string; empty?: string }) {
  if (!rows.length) return <p className="py-10 text-center text-mute">{empty}</p>;
  const top = rows[0]?.views || 1;
  return (
    <ol className="divide-y divide-line">
      {rows.map((r, i) => {
        const mine = r.userId === me;
        return (
          <li key={r.userId} className={`relative flex items-center gap-4 py-3.5 ${mine ? "-mx-3 rounded-xl bg-signal/[0.06] px-3" : ""}`}>
            <span className={`w-6 shrink-0 text-right tabular-nums ${i < 3 ? "text-signal" : "text-dim"}`}>{i + 1}</span>
            <Avatar src={r.avatarUrl} name={r.name} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-bone">
                {r.name}
                {mine && <span className="ml-2 text-[0.85rem] text-signal">You</span>}
              </p>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-panel-3">
                <div className="h-full rounded-full bg-bone/40" style={{ width: `${Math.max(4, (r.views / top) * 100)}%` }} />
              </div>
            </div>
            <p className="shrink-0 text-right tabular-nums text-bone">{compact(r.views)} views</p>
          </li>
        );
      })}
    </ol>
  );
}
