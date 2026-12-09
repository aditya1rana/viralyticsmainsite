import Link from "next/link";
import { LogOut } from "lucide-react";
import { CLIPPER_CAMPAIGNS_SINCE } from "@/lib/server/campaigns";
import { requireViewer } from "@/lib/server/auth";
import { dashboard, myAccounts, myCampaigns } from "@/lib/server/clipper";
import { clipsPerDay } from "@/lib/server/analytics";
import { Panel } from "@/components/app/Shell";
import { ProfileCard, SplitStat } from "@/components/app/Cards";
import { DailyColumns } from "@/components/charts/Charts";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { compact, money, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Profile" };

export default async function Profile() {
  const viewer = await requireViewer("/app/profile");
  const [d, campaigns, accounts, perDay] = await Promise.all([dashboard(viewer.id), myCampaigns(viewer.id), myAccounts(viewer.id), clipsPerDay({ userId: viewer.id, campaignsSince: CLIPPER_CAMPAIGNS_SINCE })]);
  const lp = d.levelProgress;
  const earnings = [
    { l: "Lifetime", v: d.estimated },
    { l: "Last 7 days", v: d.week },
    { l: "Today", v: d.today },
  ];

  return (
    <>
      <h1 className="sr-only">Your profile</h1>
      <ProfileCard viewer={viewer} d={d}>
        <div className="w-full rounded-2xl border border-line bg-ink/55 p-4 sm:w-[240px]">
          <p className="display text-[1.35rem] text-bone">Level {d.level}</p>
          <p className="mt-1 text-[0.85rem] tabular-nums text-mute">
            {whole(lp.into)} / {whole(lp.needed)} XP to level {d.level + 1}
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-panel-3" role="progressbar" aria-valuemin={0} aria-valuemax={lp.needed} aria-valuenow={lp.into} aria-label="Progress to next level">
            <div className="h-full rounded-full bg-signal" style={{ width: `${Math.min(100, (lp.into / lp.needed) * 100)}%` }} />
          </div>
          <p className="mt-2 text-[0.75rem] text-dim">XP comes from being active in the Discord.</p>
        </div>
      </ProfileCard>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="rounded-[22px] bg-panel p-5 ring-1 ring-line sm:p-6 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div>
              <h2 className="text-[1.1rem] font-medium text-bone">Your earnings</h2>
              <p className="text-[0.875rem] text-mute">Estimated from approved views at each campaign&apos;s rate.</p>
            </div>
            <Link href="/app/payouts" className="inline-flex h-10 items-center rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40">
              Payout history
            </Link>
          </div>
          <p className="mt-5 text-[0.9375rem] text-mute">Not paid yet</p>
          <p className="display mt-1 text-[clamp(2.6rem,5vw,3.6rem)] leading-none tabular-nums text-bone">{money(d.unpaid, "USD", { cents: true })}</p>
          <dl className="mt-6 grid grid-cols-3 gap-3">
            {earnings.map((e) => (
              <div key={e.l}>
                <dt className="text-[0.875rem] text-mute">{e.l}</dt>
                <dd className="display mt-1 text-[clamp(1.3rem,2.4vw,1.9rem)] leading-none tabular-nums text-bone">{money(e.v, "USD", { cents: true })}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[0.8rem] text-dim">Last 7 days and today count clips posted in that time. Paid so far: {money(d.paid, "USD", { cents: true })}.</p>
        </section>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          <SplitStat label="Total views" total={d.totalViews} parts={{ approved: d.approvedViews, pending: d.pendingViews, rejected: d.rejectedViews }} href="/app/clips" />
          <SplitStat label="Total clips" total={d.submissions} parts={{ approved: d.approved, pending: d.pending, rejected: d.rejected }} format={whole} href="/app/clips" />
        </div>
      </div>

      <Panel title="Clips you submitted, last 30 days" className="mt-4">
        <DailyColumns data={perDay} unit={["clip", "clips"]} />
      </Panel>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel title="Joined campaigns" className="xl:col-span-7" pad={false} action={<Link href="/app/campaigns" className="text-[0.875rem] text-mute hover:text-bone">See all</Link>}>
          {campaigns.length ? (
            <div className="overflow-x-auto">
              <table className="dtable">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th className="text-right">Clips</th>
                    <th className="text-right">Views</th>
                    <th className="text-right">Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.slice(0, 8).map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/app/campaigns/${c.id}`} className="flex items-center gap-2 text-bone hover:text-signal">
                          <span className="truncate">{c.name}</span>
                          <StatusPill status={c.status} />
                        </Link>
                      </td>
                      <td className="text-right tabular-nums">{whole(c.clips)}</td>
                      <td className="text-right tabular-nums">{compact(c.views)}</td>
                      <td className="text-right tabular-nums text-bone">{money(c.estimated, c.currency, { cents: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-mute">
              No campaigns yet. <Link href="/app/discover" className="text-bone underline underline-offset-4">Find one</Link>.
            </p>
          )}
        </Panel>
        <Panel title="Connected accounts" className="xl:col-span-5" pad={false} action={<Link href="/app/accounts" className="text-[0.875rem] text-mute hover:text-bone">Manage</Link>}>
          {accounts.length ? (
            <ul className="divide-y divide-line">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <PlatformGlyph platform={a.platform} />
                  <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-bone hover:text-signal">
                    @{a.handle}
                  </a>
                  <span className="tabular-nums text-mute">{a.followers != null ? `${compact(a.followers)} followers` : ""}</span>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-mute">
              No accounts yet. <Link href="/app/accounts" className="text-bone underline underline-offset-4">Connect one</Link>.
            </p>
          )}
        </Panel>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-line px-5 py-4 sm:px-6">
        <p className="text-[0.9375rem] text-mute">
          Signed in as <span className="text-bone">@{viewer.username}</span> with {viewer.provider === "google" ? "Google" : "Discord"}.
        </p>
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-full border border-line-2 px-4 text-[0.9rem] text-bone transition-colors hover:border-[#ff9a80]/60 hover:text-[#ff9a80]">
            <LogOut className="h-4 w-4" aria-hidden />
            Log out
          </button>
        </form>
      </div>
    </>
  );
}
