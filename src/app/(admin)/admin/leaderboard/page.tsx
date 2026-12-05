import Link from "next/link";
import { Crown } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { getLeaderboard, type LeaderRow } from "@/lib/server/campaigns";
import { PageTitle } from "@/components/app/Shell";
import { Tabs } from "@/components/admin/Filters";
import { Avatar } from "@/components/earn/bits";
import { compact } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Leaderboard" };

const RANGES = [
  ["ALL", "All time"],
  ["30", "Last 30 days"],
  ["7", "Last 7 days"],
] as const;

// Medal colours are used only here, for the top three places.
const MEDALS = [
  { ink: "#ffc46b", step: "h-[132px] sm:h-[150px]", glow: "rgba(255,196,107,.16)" },
  { ink: "#c9ccd6", step: "h-[96px] sm:h-[110px]", glow: "rgba(201,204,214,.10)" },
  { ink: "#d08a5a", step: "h-[72px] sm:h-[84px]", glow: "rgba(208,138,90,.12)" },
] as const;

const COLS = ["col-start-2", "col-start-1", "col-start-3"] as const;

function Podium({ rows }: { rows: LeaderRow[] }) {
  // First place stands in the middle column, second on its left and third on its right.
  const order = [0, 1, 2].filter((i) => rows[i]);
  return (
    <ol className="grid grid-cols-3 items-end gap-2.5 sm:gap-4" aria-label="Top three">
      {order.map((i) => {
        const r = rows[i];
        const m = MEDALS[i];
        return (
          <li key={r.userId} className={`row-start-1 min-w-0 ${COLS[i]}`}>
            <Link href={`/admin/users/${r.userId}`} className="group flex flex-col items-center">
              {i === 0 && <Crown className="mb-1.5 h-6 w-6" style={{ color: m.ink }} aria-hidden />}
              <span className="rounded-full p-[3px]" style={{ background: m.ink }}>
                <span className="block rounded-full bg-ink p-[2px]">
                  <Avatar src={r.avatarUrl} name={r.name} size={i === 0 ? 76 : 60} />
                </span>
              </span>
              <p className="mt-2.5 w-full truncate text-center text-[0.95rem] font-medium text-bone group-hover:text-signal">{r.name}</p>
              <p className="display mt-0.5 text-[clamp(1.25rem,2.4vw,1.75rem)] leading-none tabular-nums text-bone">{compact(r.views)}</p>
              <p className="text-[0.8rem] text-mute">views</p>
              <div
                className={`mt-3 grid w-full place-items-start justify-center rounded-t-[18px] pt-3 ${m.step}`}
                style={{ background: `linear-gradient(to bottom, ${m.glow}, transparent 90%)`, boxShadow: `inset 0 1px 0 ${m.ink}55` }}
              >
                <span className="display text-[2rem] leading-none tabular-nums" style={{ color: m.ink }}>
                  {i + 1}
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export default async function AdminLeaderboardPage({ searchParams }: PageProps<"/admin/leaderboard">) {
  await requireAdmin();
  const sp = (await searchParams) as { range?: string };
  const range = sp.range === "30" || sp.range === "7" ? sp.range : "ALL";
  const days = range === "ALL" ? undefined : Number(range);
  const rows = await getLeaderboard({ take: 50, days });
  const top = rows[0]?.views || 1;
  const period = RANGES.find(([k]) => k === range)![1].toLowerCase();

  return (
    <>
      <PageTitle title="Leaderboard" sub="Clippers ranked by approved views across every campaign. Only you can see this page." />
      <div className="mb-8">
        <Tabs base="/admin/leaderboard" param="range" value={range} options={RANGES} query={sp} />
      </div>
      <div className="max-w-4xl">
        {rows.length ? (
          <>
            <Podium rows={rows} />
            {rows.length > 3 && (
              <ol start={4} className="mt-2 space-y-1">
                {rows.slice(3).map((r, j) => (
                  <li key={r.userId}>
                    <Link href={`/admin/users/${r.userId}`} className="flex items-center gap-4 rounded-2xl px-4 py-3 transition-colors odd:bg-panel/70 hover:bg-panel-2">
                      <span className="display w-8 shrink-0 text-right text-[1.05rem] tabular-nums text-dim">{j + 4}</span>
                      <Avatar src={r.avatarUrl} name={r.name} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-bone">{r.name}</p>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-panel-3">
                          <div className="h-full rounded-full bg-bone/35" style={{ width: `${Math.max(2, (r.views / top) * 100)}%` }} />
                        </div>
                      </div>
                      <p className="w-24 shrink-0 text-right tabular-nums text-bone">
                        {compact(r.views)} <span className="text-[0.85rem] text-mute">views</span>
                      </p>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : (
          <p className="rounded-[20px] border border-dashed border-line-2 px-6 py-16 text-center text-mute">No approved clips {range === "ALL" ? "yet" : `in the ${period}`}.</p>
        )}
      </div>
    </>
  );
}
