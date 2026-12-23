import Link from "next/link";
import { LogOut } from "lucide-react";
import { CLIPPER_CAMPAIGNS_SINCE } from "@/lib/server/campaigns";
import { requireViewer } from "@/lib/server/auth";
import { dashboard, myAccounts, myCampaigns } from "@/lib/server/clipper";
import { clipsPerDay } from "@/lib/server/analytics";
import { Note, Panel, Stat, Stats, Table } from "@/components/app/Shell";
import { SplitStat } from "@/components/app/Cards";
import { DailyColumns } from "@/components/charts/Charts";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { compact, money, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Profile" };

export default async function Profile() {
  const viewer = await requireViewer("/app/profile");
  const [d, campaigns, accounts, perDay] = await Promise.all([dashboard(viewer.id), myCampaigns(viewer.id), myAccounts(viewer.id), clipsPerDay({ userId: viewer.id, campaignsSince: CLIPPER_CAMPAIGNS_SINCE })]);
  const lp = d.levelProgress;
  const usd = (n: number) => money(n, "USD", { cents: true });
  const since = d.memberSince?.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <p className="dm-rise mb-6 text-[1.0313rem] text-mute">Your profile</p>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <span className="dm-rise">
          <Avatar src={viewer.avatarUrl} name={viewer.name} size={92} />
        </span>
        <div className="min-w-0 flex-1 basis-[14rem]">
          <h1 className="display break-words text-[clamp(2.3rem,5vw,3.6rem)]">
            <span className="dtitle">
              <span>{viewer.name}</span>
            </span>
          </h1>
          <p className="dm-rise mt-2 text-[1.0313rem] text-mute [--i:3]">
            @{viewer.username}
            {since ? `, clipping since ${since}` : ""}
          </p>
        </div>
        <div className="dm-rise w-full sm:w-[260px] [--i:4]">
          <p className="flex items-baseline justify-between gap-3">
            <span className="display text-[1.5rem] text-bone">Level {d.level}</span>
            <span className="text-[0.9rem] tabular-nums text-mute">
              {whole(lp.into)} / {whole(lp.needed)} XP to level {d.level + 1}
            </span>
          </p>
          <div className="mt-3 h-1.5 bg-bone/[0.08]" role="progressbar" aria-valuemin={0} aria-valuemax={lp.needed} aria-valuenow={lp.into} aria-label="Progress to next level">
            <div className="dm-x h-full bg-signal" style={{ width: `${Math.min(100, (lp.into / lp.needed) * 100)}%`, "--i": 8 } as React.CSSProperties} />
          </div>
          <p className="mt-2.5 text-[0.875rem] text-dim">XP comes from being active in the Discord.</p>
        </div>
      </header>

      <div className="mt-14">
        <Stats className="grid-cols-2 lg:grid-cols-4">
          <Stat label="Followers" value={compact(d.followers)} hint="on your connected accounts" href="/app/accounts" />
          <Stat label="Accounts" value={whole(d.verifiedAccounts)} hint="connected and verified" href="/app/accounts" />
          <Stat label="Campaigns" value={whole(d.campaigns)} hint="joined so far" href="/app/campaigns" />
          <Stat label="Approval rate" value={d.approvalRate == null ? "None yet" : `${Math.round(d.approvalRate * 1000) / 10}%`} hint={d.approvalRate == null ? "No clips reviewed yet" : "of your reviewed clips were approved"} href="/app/clips" />
        </Stats>
      </div>

      <Panel title="Your earnings" hint="Estimated from approved views at each campaign's rate." action={<Link href="/app/payouts">Payout history</Link>} className="mt-14">
        <Stats className="grid-cols-2 lg:grid-cols-4">
          <Stat label="Not paid yet" value={usd(d.unpaid)} />
          <Stat label="Lifetime" value={usd(d.estimated)} />
          <Stat label="Last 7 days" value={usd(d.week)} />
          <Stat label="Today" value={usd(d.today)} />
        </Stats>
        <Note className="mt-7">Last 7 days and today count clips posted in that time. Paid so far: {usd(d.paid)}.</Note>
      </Panel>

      <div data-dm className="mt-14 grid gap-x-8 gap-y-10 md:grid-cols-2">
        <SplitStat label="Total views" total={d.totalViews} parts={{ approved: d.approvedViews, pending: d.pendingViews, rejected: d.rejectedViews }} href="/app/clips" />
        <SplitStat label="Total clips" total={d.submissions} parts={{ approved: d.approved, pending: d.pending, rejected: d.rejected }} format={whole} href="/app/clips" />
      </div>

      <Panel title="Clips you submitted, last 30 days" className="mt-14">
        <DailyColumns data={perDay} unit={["clip", "clips"]} />
      </Panel>

      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <Panel title="Joined campaigns" className="xl:col-span-7" action={campaigns.length > 0 && <Link href="/app/campaigns">See all</Link>}>
          {campaigns.length ? (
            <Table head={["Campaign", ">Clips", ">Views", ">Earned"]}>
              {campaigns.slice(0, 8).map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/app/campaigns/${c.id}`} className="hit flex items-center justify-between gap-3 text-bone transition-colors hover:text-signal">
                      <span className="min-w-0">{c.name}</span>
                      <StatusPill status={c.status} />
                    </Link>
                  </td>
                  <td data-l="Clips" className="text-right">{whole(c.clips)}</td>
                  <td data-l="Views" className="text-right">{compact(c.views)}</td>
                  <td data-l="Earned" className="text-right text-bone">{money(c.estimated, c.currency, { cents: true })}</td>
                </tr>
              ))}
            </Table>
          ) : (
            <p className="text-mute">
              No campaigns yet. <Link href="/app/discover" className="hit text-bone underline underline-offset-4">Find one</Link>.
            </p>
          )}
        </Panel>
        <Panel title="Connected accounts" className="xl:col-span-5" action={accounts.length > 0 && <Link href="/app/accounts">Manage</Link>}>
          {accounts.length ? (
            <ul data-dm className="dm-list">
              {accounts.map((a) => (
                <li key={a.id} className="flex min-h-14 items-center gap-3.5 border-b border-line py-3 last:border-b-0">
                  <PlatformGlyph platform={a.platform} className="h-[18px] w-[18px] shrink-0" />
                  <span className="min-w-0 flex-1">
                    <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="hit block truncate text-bone transition-colors hover:text-signal">
                      @{a.handle}
                    </a>
                    {a.followers != null && <span className="block text-[0.875rem] tabular-nums text-dim">{compact(a.followers)} followers</span>}
                  </span>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-mute">
              No accounts yet. <Link href="/app/accounts" className="hit text-bone underline underline-offset-4">Connect one</Link>.
            </p>
          )}
        </Panel>
      </div>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-mute">
          Signed in as <span className="text-bone">@{viewer.username}</span> with {viewer.provider === "google" ? "Google" : "Discord"}.
        </p>
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone transition-colors hover:border-[#ff9a80]/60 hover:text-[#ff9a80]">
            <LogOut className="h-4 w-4" aria-hidden />
            Log out
          </button>
        </form>
      </div>
    </>
  );
}
