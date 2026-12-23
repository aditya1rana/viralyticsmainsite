import { compact } from "@/lib/format";

/** How far a campaign's views are towards its goal, said in words under a bar that draws in. */
export function GoalBar({ views, goal, big = false }: { views: number; goal: number; big?: boolean }) {
  const share = Math.min(1, views / goal);
  const pct = Math.floor((views / goal) * 100);
  return (
    <span className="block">
      <span className={`block bg-bone/[0.09] ${big ? "h-2.5" : "h-1.5"}`} aria-hidden>
        <span className="dm-x block h-full rounded-r-[4px] bg-signal" style={{ width: `${Math.max(0.5, share * 100)}%`, "--i": 4 } as React.CSSProperties} />
      </span>
      <span className={`block text-mute ${big ? "mt-4 text-[0.9688rem]" : "mt-2.5 text-[0.9rem]"}`}>
        {pct >= 100 ? (
          <>
            <span className="tabular-nums text-bone">{pct}%</span> of the {compact(goal)} goal. <span className="text-bone">Goal reached</span>
          </>
        ) : (
          <>
            <span className="tabular-nums text-bone">{pct}%</span> of the {compact(goal)} goal
          </>
        )}
      </span>
    </span>
  );
}
