import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { dashboard } from "@/lib/server/clipper";
import { getBoard } from "@/lib/server/campaigns";
import { MemberNotice } from "@/components/app/MemberNotice";
import { EarningsCard, ProfileCard, SplitStat } from "@/components/app/Cards";
import { Rail } from "@/components/app/Rail";
import { CampaignCard } from "@/components/earn/CampaignCard";
import { money, whole } from "@/lib/format";

export const metadata = { title: "Home" };
// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export default async function AppHome() {
  const viewer = await requireViewer("/app");
  const [d, board] = await Promise.all([dashboard(viewer.id), getBoard()]);
  const live = board.live.filter((c) => c.status === "ACTIVE");

  const steps = [
    { done: d.verifiedAccounts > 0, t: "Connect an account", note: "Prove a page is yours with a bio code.", href: "/app/accounts" },
    { done: d.campaigns > 0, t: "Join a campaign", note: "Read the brief and pick your accounts.", href: "/app/discover" },
    { done: d.submissions > 0, t: "Submit your first clip", note: "Post it, then paste the link on the campaign.", href: "/app/campaigns" },
  ];
  const setup = steps.filter((s) => s.done).length;

  return (
    <>
      {!viewer.isMember && <MemberNotice />}
      <h1 className="display mb-6 text-[clamp(1.7rem,3vw,2.3rem)] text-bone">Welcome back, {viewer.name.split(" ")[0]}</h1>

      {/* Profile and earnings share a row at equal height; the stats get a full row of their own, so neither column leaves a gap. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProfileCard viewer={viewer} d={d} className="h-full" />
        </div>
        <div className="lg:col-span-5">
          <EarningsCard d={d} className="h-full" />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SplitStat label="Total views" total={d.totalViews} parts={{ approved: d.approvedViews, pending: d.pendingViews, rejected: d.rejectedViews }} href="/app/clips" />
        <SplitStat label="Clips submitted" total={d.submissions} parts={{ approved: d.approved, pending: d.pending, rejected: d.rejected }} format={whole} href="/app/clips" />
        <Link href="/app/payouts" className="group flex flex-col rounded-[22px] border border-line bg-panel p-5 transition-colors hover:border-line-2 sm:col-span-2 xl:col-span-1">
          <p className="text-[0.9375rem] text-mute">Earned in the last 7 days</p>
          <p className="display mt-2 text-[2.1rem] leading-none tabular-nums text-go">{money(d.week, "USD", { cents: true })}</p>
          <p className="mt-auto pt-4 text-[0.9rem] text-mute">
            <span className="tabular-nums text-bone">{money(d.today, "USD", { cents: true })}</span> today
          </p>
        </Link>
      </div>

      {setup < steps.length && (
        <section className="mt-6 rounded-[22px] border border-line bg-panel p-5 sm:p-6" aria-labelledby="setup-title">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="setup-title" className="font-medium text-bone">
              Get set up
            </h2>
            <p className="text-[0.9rem] text-mute">
              {setup} of {steps.length} done
            </p>
          </div>
          <ol className="mt-4 grid gap-2 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.t}>
                <Link href={s.href} className="flex h-full items-start gap-3.5 rounded-2xl border border-line p-4 transition-colors hover:border-line-2 hover:bg-bone/[0.02]">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-[0.9rem] ${s.done ? "border-go bg-go/10 text-go" : "border-line-2 text-mute"}`}>
                    {s.done ? <Check className="h-4 w-4" aria-label="Done" /> : i + 1}
                  </span>
                  <span>
                    <span className={`block ${s.done ? "text-mute line-through" : "text-bone"}`}>{s.t}</span>
                    <span className="mt-0.5 block text-[0.875rem] text-dim">{s.note}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-12" aria-labelledby="live-title">
        <div className="mb-5 flex h-10 items-center gap-4 pr-28">
          <h2 id="live-title" className="display text-[1.6rem] text-bone">
            Live now
          </h2>
          <Link href="/app/discover" className="inline-flex items-center gap-1 text-[0.9375rem] text-signal hover:text-ember">
            View all <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {live.length ? (
          <Rail label="Live campaigns">
            {live.map((c, i) => (
              <div role="listitem" key={c.id}>
                <CampaignCard c={c} priority={i < 2} href={`/app/campaigns/${c.id}`} />
              </div>
            ))}
          </Rail>
        ) : (
          <p className="rounded-[20px] border border-dashed border-line-2 px-6 py-12 text-center text-mute">No campaigns are live right now. New ones are announced in the Discord first.</p>
        )}
      </section>
    </>
  );
}
