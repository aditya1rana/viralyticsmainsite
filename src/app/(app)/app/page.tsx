import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { dashboard } from "@/lib/server/clipper";
import { getLiveCampaigns } from "@/lib/server/campaigns";
import { MemberNotice } from "@/components/app/MemberNotice";
import { Earned, ghostButton, primaryButton, SplitStat } from "@/components/app/Cards";
import { Empty, Panel, Stat, Stats } from "@/components/app/Shell";
import { Rail } from "@/components/app/Rail";
import { Avatar } from "@/components/earn/bits";
import { CampaignCard } from "@/components/earn/CampaignCard";
import { compact, money, whole } from "@/lib/format";

export const metadata = { title: "Home" };
// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export default async function AppHome() {
  const viewer = await requireViewer("/app");
  const [d, live] = await Promise.all([dashboard(viewer.id), getLiveCampaigns()]);

  const steps = [
    { done: d.verifiedAccounts > 0, t: "Connect an account", note: "Prove a page is yours with a bio code.", href: "/app/accounts" },
    { done: d.campaigns > 0, t: "Join a campaign", note: "Read the brief and pick your accounts.", href: "/app/discover" },
    { done: d.submissions > 0, t: "Submit your first clip", note: "Post it, then paste the link on the campaign.", href: "/app/campaigns" },
  ];
  const setup = steps.filter((s) => s.done).length;
  const next = steps.findIndex((s) => !s.done);
  const since = d.memberSince?.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const usd = (n: number) => money(n, "USD", { cents: true });

  return (
    <>
      {!viewer.canClip && <MemberNotice />}
      <header className="mb-10 flex items-center gap-4 sm:gap-5">
        <span className="dm-rise shrink-0">
          <Avatar src={viewer.avatarUrl} name={viewer.name} size={64} />
        </span>
        <div className="min-w-0">
          <h1 className="wide text-[clamp(1.45rem,3.4vw,2rem)] font-semibold leading-tight text-bone">Welcome back, {viewer.name.split(" ")[0]}</h1>
          <p className="mt-1 text-[0.9688rem] text-mute">
            <span className="break-words">@{viewer.username}</span>
            {since ? `, clipping since ${since}` : ""}
          </p>
        </div>
      </header>

      <Earned d={d} label="Total earnings">
        <Link href={d.campaigns ? "/app/clips" : "/app/discover"} className={primaryButton}>
          {d.campaigns ? "Submit a clip" : "Find a campaign"}
        </Link>
        <Link href="/app/campaigns" className={ghostButton}>
          My campaigns
        </Link>
        <Link href="/app/payouts" className={ghostButton}>
          Payouts
        </Link>
      </Earned>

      {setup < steps.length && (
        <Panel title="Get set up" action={`${setup} of ${steps.length} done`} className="mt-14">
          <ol className="grid gap-x-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.t} className="max-md:border-b max-md:border-line max-md:last:border-b-0">
                <Link href={s.href} className="group flex h-full items-start gap-4 py-4 md:py-1">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[0.95rem] font-medium tabular-nums ${s.done ? "bg-go/15 text-go" : i === next ? "bg-signal text-ink" : "border border-line-2 text-mute"}`}>
                    {s.done ? <Check className="h-4 w-4" aria-label="Done" /> : i + 1}
                  </span>
                  <span>
                    <span className={`block text-[1.0625rem] transition-colors group-hover:text-signal ${s.done ? "text-mute" : "text-bone"}`}>{s.t}</span>
                    <span className="mt-0.5 block text-[0.9375rem] text-dim">{s.done ? "Done" : s.note}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Panel>
      )}

      <div data-dm className="mt-14 grid gap-x-8 gap-y-10 md:grid-cols-2">
        <SplitStat label="Total views" total={d.totalViews} parts={{ approved: d.approvedViews, pending: d.pendingViews, rejected: d.rejectedViews }} href="/app/clips" />
        <SplitStat label="Clips submitted" total={d.submissions} parts={{ approved: d.approved, pending: d.pending, rejected: d.rejected }} format={whole} href="/app/clips" />
      </div>
      <div className="mt-10">
        <Stats className="grid-cols-2 lg:grid-cols-5 max-lg:[&>*:first-child]:col-span-2">
          <Stat label="Earned in the last 7 days" value={usd(d.week)} hint={`${usd(d.today)} of it today`} href="/app/payouts" />
          <Stat label="Approval rate" value={d.approvalRate == null ? "None yet" : `${Math.round(d.approvalRate * 1000) / 10}%`} hint={d.approvalRate == null ? "No clips reviewed yet" : "of your reviewed clips were approved"} href="/app/clips" />
          <Stat label="Followers" value={compact(d.followers)} hint="on your connected accounts" href="/app/accounts" />
          <Stat label="Accounts" value={whole(d.verifiedAccounts)} hint="connected and verified" href="/app/accounts" />
          <Stat label="Campaigns" value={whole(d.campaigns)} hint="joined so far" href="/app/campaigns" />
        </Stats>
      </div>

      <Panel
        title="Live now"
        className="mt-14"
        action={
          <Link href="/app/discover" className="group inline-flex items-center gap-1.5">
            View all {live.length > 3 ? live.length : ""} <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-1" aria-hidden />
          </Link>
        }
      >
        {live.length ? (
          <Rail label="Live campaigns">
            {live.map((c, i) => (
              <div role="listitem" key={c.id}>
                <CampaignCard c={c} priority={i < 2} href={`/app/campaigns/${c.id}`} />
              </div>
            ))}
          </Rail>
        ) : (
          <Empty title="No campaigns are live right now">New ones are announced in the Discord first.</Empty>
        )}
      </Panel>
    </>
  );
}
