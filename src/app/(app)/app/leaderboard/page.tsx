import Link from "next/link";
import { Crown } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { getLeaderboard, type LeaderRow } from "@/lib/server/campaigns";
import { myRank } from "@/lib/server/clipper";
import { PageTitle } from "@/components/app/Shell";
import { Tabs } from "@/components/admin/Filters";
import { Avatar } from "@/components/earn/bits";
import { compact, whole } from "@/lib/format";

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

function Podium({ rows, me }: { rows: LeaderRow[]; me: string }) {
  // First place stands in the middle column, second on its left and third on its right.
  const order = [0, 1, 2].filter((i) => rows[i]);
  return (
    <ol className="grid grid-cols-3 items-end gap-2.5 sm:gap-4" aria-label="Top three">
      {order.map((i) => {
        const r = rows[i];
        const m = MEDALS[i];
        const mine = r.userId === me;
        return (
          <li key={r.userId} className={`row-start-1 flex min-w-0 flex-col items-center ${COLS[i]}`}>
            {i === 0 && <Crown className="mb-1.5 h-6 w-6" style={{ color: m.ink }} aria-hidden />}
            <span className="rounded-full p-[3px]" style={{ background: m.ink }}>
              <span className="block rounded-full bg-ink p-[2px]">
                <Avatar src={r.avatarUrl} name={r.name} size={i === 0 ? 76 : 60} />
              </span>
            </span>
            <p className="mt-2.5 w-full truncate text-center text-[0.95rem] font-medium text-bone">
              {r.name}
              {mine && <span className="ml-1.5 text-signal">(you)</span>}
            </p>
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
          </li>
        );
      })}
    </ol>
  );
}

export default async function LeaderboardPage({ searchParams }: PageProps<"/app/leaderboard">) {
  const viewer = await requireViewer("/app/leaderboard");
  const sp = (await searchParams) as { range?: string };
  const range = sp.range === "30" || sp.range === "7" ? sp.range : "ALL";
  const days = range === "ALL" ? undefined : Number(range);
  const [rows, me] = await Promise.all([getLeaderboard({ take: 50, days }), myRank(viewer.id, days)]);
  const top = rows[0]?.views || 1;
  const rest = rows.slice(3);
  const period = RANGES.find(([k]) => k === range)![1].toLowerCase();
  const onBoard = rows.some((r) => r.userId === viewer.id);

  return (
    <>
      <PageTitle title="Leaderboard" sub="Clippers ranked by approved views across every campaign. Only names and views are shown." />
      <div className="mb-8">
        <Tabs base="/app/leaderboard" param="range" value={range} options={RANGES} query={sp} />
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        {/* Your place first on small screens, pinned beside the board on wide ones. */}
        <aside className="xl:order-2 xl:col-span-4">
          <div className="rounded-[22px] bg-[radial-gradient(120%_90%_at_100%_0%,rgba(255,90,31,.16),transparent_60%),var(--panel)] p-5 ring-1 ring-line xl:sticky xl:top-[88px] sm:p-6">
            <div className="flex items-center gap-3">
              <Avatar src={viewer.avatarUrl} name={viewer.name} size={44} />
              <div className="min-w-0">
                <p className="truncate font-medium text-bone">{viewer.name}</p>
                <p className="text-[0.875rem] text-mute">Your place, {period}</p>
              </div>
            </div>
            {me ? (
              <>
                <div className="mt-5 flex items-end justify-between gap-4">
                  <p className="display text-[3.4rem] leading-[0.85] tabular-nums text-bone">#{whole(me.rank)}</p>
                  <p className="pb-1 text-right text-[0.9rem] text-mute">of {whole(me.of)} clippers</p>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-2">
                  <div className="rounded-2xl bg-ink/60 p-3.5">
                    <dt className="text-[0.8rem] text-mute">Approved views</dt>
                    <dd className="display mt-1 text-[1.35rem] leading-none tabular-nums text-bone">{compact(me.views)}</dd>
                  </div>
                  <div className="rounded-2xl bg-ink/60 p-3.5">
                    <dt className="text-[0.8rem] text-mute">{me.ahead == null ? "Lead" : `To move up to #${whole(me.rank - 1)}`}</dt>
                    <dd className="display mt-1 text-[1.35rem] leading-none tabular-nums text-signal">
                      {me.ahead == null ? "Top spot" : `+${compact(me.ahead - me.views + 1)}`}
                    </dd>
                  </div>
                </dl>
                {me.ahead != null && (
                  <div className="mt-4">
                    <div className="h-2 overflow-hidden rounded-full bg-panel-3" role="img" aria-label={`${Math.round((me.views / me.ahead) * 100)}% of the way to the next place`}>
                      <div className="h-full rounded-full bg-signal" style={{ width: `${Math.max(3, Math.min(100, (me.views / me.ahead) * 100))}%` }} />
                    </div>
                    <p className="mt-2 text-[0.85rem] text-mute">Views count once your clips are approved.</p>
                  </div>
                )}
                {!onBoard && <p className="mt-3 text-[0.85rem] text-dim">The board lists the top {rows.length}.</p>}
              </>
            ) : (
              <div className="mt-5">
                <p className="text-bone">You&apos;re not on the board {range === "ALL" ? "yet" : "for this period"}.</p>
                <p className="mt-1 text-[0.9rem] text-mute">Get a clip approved and its views put you here.</p>
                <Link href="/app/discover" className="mt-4 inline-flex h-10 items-center rounded-full bg-signal px-4 text-[0.9rem] font-medium text-ink hover:bg-ember">
                  Find a campaign
                </Link>
              </div>
            )}
          </div>
        </aside>

        <div className="min-w-0 xl:order-1 xl:col-span-8">
          {rows.length ? (
            <>
              <Podium rows={rows} me={viewer.id} />
              {rest.length > 0 && (
                <ol start={4} className="mt-2 space-y-1">
                  {rest.map((r, j) => {
                    const mine = r.userId === viewer.id;
                    return (
                      <li key={r.userId} className={`flex items-center gap-4 rounded-2xl px-4 py-3 ${mine ? "bg-signal/[0.08] ring-1 ring-signal/30" : "odd:bg-panel/70"}`}>
                        <span className="display w-8 shrink-0 text-right text-[1.05rem] tabular-nums text-dim">{j + 4}</span>
                        <Avatar src={r.avatarUrl} name={r.name} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-bone">
                            {r.name}
                            {mine && <span className="ml-2 text-[0.85rem] text-signal">You</span>}
                          </p>
                          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-panel-3">
                            <div className={`h-full rounded-full ${mine ? "bg-signal" : "bg-bone/35"}`} style={{ width: `${Math.max(2, (r.views / top) * 100)}%` }} />
                          </div>
                        </div>
                        <p className="w-24 shrink-0 text-right tabular-nums text-bone">
                          {compact(r.views)} <span className="text-[0.85rem] text-mute">views</span>
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          ) : (
            <p className="rounded-[20px] border border-dashed border-line-2 px-6 py-16 text-center text-mute">No approved clips {range === "ALL" ? "yet" : `in the ${period}`}.</p>
          )}
        </div>
      </div>
    </>
  );
}
