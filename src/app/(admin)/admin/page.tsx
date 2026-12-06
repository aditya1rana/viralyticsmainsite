import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminOverview } from "@/lib/server/admin";
import { discordOverview } from "@/lib/server/bot";
import { PageTitle, Panel } from "@/components/app/Shell";
import { Bars, DailyColumns, DivergingColumns, LevelLine, SegmentBar, StackedColumns, STATUS_COLORS, TrendStat } from "@/components/charts/Charts";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { lastTwo } from "@/lib/server/analytics";
import { ago, compact, money, whole } from "@/lib/format";
import { platformInfo } from "@/lib/platforms";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

const TICKET_LABEL: Record<string, string> = {
  SUPPORT: "Support",
  PAYMENT: "Payments",
  CAMPAIGN_HELP: "Campaign help",
  PARTNERSHIP: "Partnerships",
  BUG_REPORT: "Bug reports",
  OTHER: "Other",
};

function ColumnHead({ title, sub, href, link }: { title: string; sub: string; href: string; link: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
      <div>
        <h2 className="display text-[1.6rem] text-bone">{title}</h2>
        <p className="mt-1 text-[0.9rem] text-mute">{sub}</p>
      </div>
      <Link href={href} className="text-[0.9rem] text-mute hover:text-bone">
        {link}
      </Link>
    </div>
  );
}

export default async function AdminHome() {
  await requireAdmin();
  const [o, d] = await Promise.all([adminOverview(), discordOverview()]);
  const todo = [
    { n: o.pendingClips, t: "clips waiting for review", href: "/admin/clips?status=PENDING" },
    { n: o.pendingApplications, t: "account applications to review", href: "/admin/applications" },
    { n: o.pendingAccounts, t: "accounts waiting for their bio code", href: "/admin/accounts?status=PENDING" },
    { n: d.ticketsOpen, t: "open tickets in Discord", href: "/admin/moderation?status=OPEN" },
  ];
  const clipsDaily = o.perDay.map((p) => ({ day: p.day, label: p.label, n: p.approved + p.pending + p.rejected }));
  const joins7 = lastTwo(d.joins);
  const clips7 = lastTwo(clipsDaily);
  const views7 = lastTwo(o.viewsPerDay);
  const net30 = d.memberCount.at(-1)!.n - (d.memberCount.at(-31)?.n ?? d.memberCount[0].n);
  const clipStatus = [
    { key: "approved", label: "Approved", color: STATUS_COLORS.good },
    { key: "pending", label: "Waiting", color: STATUS_COLORS.waiting },
    { key: "rejected", label: "Rejected", color: STATUS_COLORS.bad },
  ] as const;
  return (
    <>
      <PageTitle
        title="Overview"
        sub="The Discord server and the clips at a glance, last 30 days unless a chart says otherwise. Hover any bar or line for the exact number."
        action={
          <Link href="/admin/campaigns/new" className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
            New campaign
          </Link>
        }
      />

      <Panel title="To do" className="mb-6">
        <ul className="grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
          {todo.map((t) => (
            <li key={t.t}>
              <Link href={t.href} className="flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-bone/[0.03]">
                <span className={`display min-w-10 text-right text-[1.6rem] leading-none tabular-nums ${t.n ? "text-signal" : "text-dim"}`}>{t.n}</span>
                <span className="text-[0.9375rem] text-bone">{t.t}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <TrendStat label="Members in the server" value={whole(d.active)} delta={net30} period="in 30 days" trend={d.memberCount.slice(-30).map((p) => p.n)} href="/admin/members" />
        <TrendStat label="Joined, last 7 days" value={whole(joins7.now)} delta={joins7.now - joins7.before} trend={d.joins.map((p) => p.n)} href="/admin/members?sort=joined" />
        <TrendStat label="Clips, last 7 days" value={whole(clips7.now)} delta={clips7.now - clips7.before} trend={clipsDaily.map((p) => p.n)} href="/admin/clips" />
        <TrendStat label="Views on new clips, 7 days" value={compact(views7.now)} delta={views7.now - views7.before} format={compact} trend={o.viewsPerDay.map((p) => p.n)} />
        <TrendStat label="Waiting for review" value={whole(o.pendingClips)} hint={`${whole(o.flaggedClips)} flagged`} href="/admin/clips?status=PENDING" />
        <TrendStat label="Owed to clippers" value={money(o.payoutsOwed)} hint={`${money(o.payoutsPaid)} paid so far`} href="/admin/payouts" />
      </div>

      <div className="grid grid-cols-1 gap-10 2xl:grid-cols-2 2xl:gap-8">
        {/* Discord */}
        <section aria-label="Discord server" className="min-w-0 space-y-4">
          <ColumnHead title="Discord server" sub="Members, invites and tickets, from the bot." href="/admin/members" link="All members" />
          <Panel title="Members over the last 90 days">
            <LevelLine data={d.memberCount} unit="members" />
          </Panel>
          <Panel title="Joins and leaves per day">
            <DivergingColumns up={d.joins} down={d.leaves} upLabel="Joined" downLabel="Left" />
          </Panel>
          <Panel title="Who's in the server">
            <p className="mb-3 text-[0.9rem] text-mute">Verification</p>
            <SegmentBar
              label="Verification"
              parts={[
                { label: "Verified", value: d.verified, color: STATUS_COLORS.good },
                { label: "Not verified yet", value: d.unverified, color: STATUS_COLORS.waiting },
                { label: "Denied or suspended", value: d.denied, color: STATUS_COLORS.bad },
              ]}
            />
            <p className="mb-3 mt-6 text-[0.9rem] text-mute">Invites</p>
            <SegmentBar
              label="Invites"
              parts={[
                { label: "Still in the server", value: d.invites.valid, color: STATUS_COLORS.good },
                { label: "Left again", value: d.invites.left, color: STATUS_COLORS.waiting },
                { label: "Fake or revoked", value: d.invites.fake, color: STATUS_COLORS.bad },
              ]}
            />
          </Panel>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="Top inviters">
              <Bars
                rows={d.topInviters.map((m) => ({ key: m.user.id, label: m.user.globalName || m.user.username, value: m.totalInvites, href: `/admin/members/${m.user.id}` }))}
                format={whole}
                empty="No invites tracked yet."
              />
            </Panel>
            <Panel title="Tickets" action={<Link href="/admin/moderation" className="text-[0.875rem] text-mute hover:text-bone">All tickets</Link>}>
              <SegmentBar
                label="Tickets"
                parts={[
                  { label: "Open", value: d.ticketsOpen, color: STATUS_COLORS.waiting },
                  { label: "Closed", value: d.ticketsClosed, color: STATUS_COLORS.good },
                ]}
              />
              <p className="mb-3 mt-6 text-[0.9rem] text-mute">By type</p>
              <Bars rows={d.ticketCats.map((t) => ({ key: t.category, label: TICKET_LABEL[t.category] ?? t.category, value: t.n }))} format={whole} empty="No tickets yet." />
            </Panel>
          </div>
          <Panel title="Newest members" pad={false}>
            <ul className="divide-y divide-line">
              {d.recentJoins.map((m) => (
                <li key={m.user.id}>
                  <Link href={`/admin/members/${m.user.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-bone/[0.02]">
                    <Avatar src={m.user.avatarUrl} name={m.user.globalName || m.user.username} size={26} />
                    <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-bone">{m.user.globalName || m.user.username}</span>
                    {m.hasLeft && <span className="text-[0.8rem] text-dim">left</span>}
                    <span className="text-[0.8rem] text-dim">{ago(m.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </section>

        {/* Clips and campaigns */}
        <section aria-label="Clips and campaigns" className="min-w-0 space-y-4">
          <ColumnHead title="Clips and campaigns" sub="Every campaign, old ones included." href="/admin/campaigns" link="All campaigns" />
          <Panel title="Clips submitted per day" action={<Link href="/admin/clips" className="text-[0.875rem] text-mute hover:text-bone">All clips</Link>}>
            <StackedColumns data={o.perDay} series={[...clipStatus]} unit="clips" />
          </Panel>
          <Panel title="Views on the clips submitted each day">
            <DailyColumns data={o.viewsPerDay} unit="views" />
          </Panel>
          <Panel title="Review and accounts">
            <p className="mb-3 text-[0.9rem] text-mute">Every clip, by review status</p>
            <SegmentBar
              label="Clips by review status"
              parts={[
                { label: "Approved", value: o.approvedClips, color: STATUS_COLORS.good },
                { label: "Waiting", value: o.pendingClips, color: STATUS_COLORS.waiting },
                { label: "Rejected", value: o.rejectedClips, color: STATUS_COLORS.bad },
              ]}
            />
            <p className="mb-3 mt-6 text-[0.9rem] text-mute">Connected accounts</p>
            <SegmentBar
              label="Connected accounts"
              parts={[
                { label: "Verified", value: o.accounts.verified, color: STATUS_COLORS.good },
                { label: "Waiting for bio code", value: o.accounts.pending, color: STATUS_COLORS.waiting },
              ]}
            />
            <p className="mb-3 mt-6 text-[0.9rem] text-mute">Payouts</p>
            <SegmentBar
              label="Payouts"
              format={(n) => money(n)}
              parts={[
                { label: "Paid", value: o.payoutsPaid, color: STATUS_COLORS.good },
                { label: "Owed", value: o.payoutsOwed, color: STATUS_COLORS.waiting },
              ]}
            />
          </Panel>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="Clips by campaign">
              <Bars rows={o.byCampaign.map((b) => ({ key: b.id, label: b.name, value: b.clips, detail: `${compact(b.views)} views`, href: `/admin/campaigns/${b.id}` }))} format={whole} empty="No clips yet." />
            </Panel>
            <Panel title="Clips by platform">
              <Bars rows={o.byPlatform.map((p) => ({ key: p.platform, label: platformInfo[p.platform].label, value: p.clips, detail: `${compact(p.views)} views` }))} format={whole} empty="No clips yet." />
            </Panel>
          </div>
          <Panel title="Latest clips to review" pad={false} action={<Link href="/admin/clips?status=PENDING" className="text-[0.875rem] text-mute hover:text-bone">Review all</Link>}>
            {o.recent.length ? (
              <ul className="divide-y divide-line">
                {o.recent.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar src={s.user.avatarUrl} name={s.user.globalName || s.user.username} size={28} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.9375rem] text-bone">
                        {s.user.globalName || s.user.username} <span className="text-mute">in</span> {s.campaign.name}
                      </p>
                      <p className="flex items-center gap-2 text-[0.8rem] text-dim">
                        <PlatformGlyph platform={s.platform} className="h-3 w-3" /> {ago(s.createdAt)}
                      </p>
                    </div>
                    <StatusPill status={s.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-10 text-center text-mute">Nothing waiting.</p>
            )}
          </Panel>
        </section>
      </div>
    </>
  );
}
