import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminOverview } from "@/lib/server/admin";
import { discordOverview } from "@/lib/server/bot";
import { websiteOverview } from "@/lib/server/websiteClippers";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { Bars, DailyColumns, LevelLine, SegmentBar, STATUS_COLORS } from "@/components/charts/Charts";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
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
  const [o, d, w] = await Promise.all([adminOverview(), discordOverview(), websiteOverview()]);
  const todo = [
    { n: o.pendingClips, t: "clips waiting for review", href: "/admin/clips?status=PENDING" },
    { n: o.pendingApplications, t: "account applications to review", href: "/admin/applications" },
    { n: o.pendingAccounts, t: "accounts waiting for their bio code", href: "/admin/accounts?status=PENDING" },
    { n: d.ticketsOpen, t: "open tickets in Discord", href: "/admin/moderation?status=OPEN" },
  ];
  const reviewed = o.approvedClips + o.rejectedClips;
  const topValid = Math.max(0, ...d.topInviters.map((m) => m.valid));
  return (
    <>
      <PageTitle
        title="Overview"
        sub="The Discord server on the left, clips and campaigns on the right. The site and the bot share one database, so this is what the bot sees."
        action={
          <Link href="/admin/campaigns/new" className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
            New campaign
          </Link>
        }
      />

      <Panel title="To do" className="mb-8">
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

      {w && (
        <section aria-label="Clippers on the website" className="mb-10">
          <ColumnHead title="On the website" sub="Clippers who have signed in to the site, and the accounts they've connected." href="/admin/website-clippers" link="All website clippers" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            <Stat label="Clippers on the site" value={whole(w.people)} hint={`${whole(w.newWeek)} new in 7 days`} />
            <Stat label="Signed in, 7 days" value={whole(w.signedInWeek)} hint={`${whole(w.signedInNow)} signed in now`} />
            <Stat label="Connected accounts" value={whole(w.verified)} hint={`${whole(w.pending)} waiting for the bio code`} />
            <Stat label="With an account" value={whole(w.withAccounts)} hint={`${whole(Math.max(0, w.people - w.withAccounts))} haven't connected one`} />
            <Stat label="In a campaign" value={whole(w.inCampaign)} hint="approved in at least one" />
            <Stat label="Sent clips" value={whole(w.withClips)} hint={`${whole(w.clips)} clips in all`} />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel title="Newest on the website" pad={false} action={<Link href="/admin/website-clippers" className="text-[0.875rem] text-mute hover:text-bone">See all</Link>}>
              {w.newest.length ? (
                <ul className="divide-y divide-line">
                  {w.newest.map((u) => (
                    <li key={u.id}>
                      <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-bone/[0.02]">
                        <Avatar src={u.avatarUrl} name={u.globalName || u.username} size={28} />
                        <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-bone">{u.globalName || u.username}</span>
                        <span className="text-[0.8rem] text-mute">{u.accounts ? `${u.accounts} account${u.accounts === 1 ? "" : "s"}` : "no account yet"}</span>
                        <span className="w-20 text-right text-[0.8rem] text-dim">{ago(u.first)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-mute">No one has signed in yet.</p>
              )}
            </Panel>
            <Panel title="Connected accounts by platform" action={<Link href="/admin/accounts" className="text-[0.875rem] text-mute hover:text-bone">All accounts</Link>}>
              <Bars rows={w.platforms.map((p) => ({ key: p.platform, label: platformInfo[p.platform].label, value: p.n }))} format={whole} empty="No accounts connected yet." />
            </Panel>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-10 2xl:grid-cols-2 2xl:gap-8">
        {/* Discord */}
        <section aria-label="Discord server" className="min-w-0">
          <ColumnHead title="Discord server" sub="Members, invites and tickets, from the bot." href="/admin/members" link="All members" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Stat label="Members now" value={whole(d.active)} hint={`${whole(d.left)} have left`} />
            <Stat label="Joined, 7 days" value={whole(d.joinedWeek)} hint={`${whole(d.leftWeek)} left`} />
            <Stat label="Verified" value={whole(d.verified)} hint={`${whole(d.unverified)} not yet`} />
            <Stat label="Invites" value={whole(d.invites.valid)} hint={`${whole(d.invites.fake)} fake, ${whole(d.invites.left)} left`} />
            <Stat label="Open tickets" value={whole(d.ticketsOpen)} hint={`${whole(d.ticketsClosed)} closed`} />
            <Stat label="Messages counted" value={compact(d.messages)} hint={`top level ${d.maxLevel}`} />
          </div>
          <Panel title="Members over the last 90 days" className="mt-4">
            <LevelLine data={d.memberCount} unit={["member", "members"]} />
          </Panel>
          <Panel title="Joins and leaves per day" className="mt-4">
            <DailyColumns data={d.joins} unit={["joined", "joined"]} />
            <p className="mb-2 mt-5 text-[0.85rem] text-mute">Left</p>
            <DailyColumns data={d.leaves} unit={["left", "left"]} height={90} />
          </Panel>
          <Panel title="Top inviters" className="mt-4" pad={false} action={<span className="text-[0.85rem] text-dim">Valid = total + bonus - left - fake</span>}>
            {d.topInviters.length ? (
              <ol className="divide-y divide-line">
                {d.topInviters.map((m, i) => {
                  const name = m.user.globalName || m.user.username;
                  return (
                    <li key={m.user.id}>
                      <Link href={`/admin/members/${m.user.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-bone/[0.02]">
                        <span className={`w-5 shrink-0 text-right text-[0.9rem] tabular-nums ${i < 3 ? "text-signal" : "text-dim"}`}>{i + 1}</span>
                        <Avatar src={m.user.avatarUrl} name={name} size={40} />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-baseline gap-2">
                            <span className="truncate text-[0.9375rem] font-medium text-bone">{name}</span>
                            {m.user.globalName && <span className="truncate text-[0.8rem] text-dim">@{m.user.username}</span>}
                          </p>
                          <p className="mt-0.5 text-[0.8rem] text-mute">
                            {whole(m.totalInvites)} total, {whole(m.bonusInvites)} bonus, {whole(m.leftInvites)} left, {whole(m.fakeInvites)} fake
                          </p>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bone/[0.06]">
                            <div className="h-full rounded-full bg-signal" style={{ width: `${topValid ? Math.max(2, (Math.max(0, m.valid) / topValid) * 100) : 0}%` }} />
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="display text-[1.4rem] leading-none tabular-nums text-bone">{whole(m.valid)}</p>
                          <p className="mt-1 text-[0.75rem] text-dim">{m.hasLeft ? "has left" : `joined ${ago(m.createdAt)}`}</p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="px-5 py-8 text-center text-mute">No invites tracked yet.</p>
            )}
          </Panel>
          <Panel title="Tickets by type" className="mt-4" action={<Link href="/admin/moderation" className="text-[0.875rem] text-mute hover:text-bone">All tickets</Link>}>
            <Bars rows={d.ticketCats.map((t) => ({ key: t.category, label: TICKET_LABEL[t.category] ?? t.category, value: t.n }))} format={whole} empty="No tickets yet." />
          </Panel>
          <Panel title="Newest members" className="mt-4" pad={false}>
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
        <section aria-label="Clips and campaigns" className="min-w-0">
          <ColumnHead title="Clips and campaigns" sub="Every campaign, old ones included." href="/admin/campaigns" link="All campaigns" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Stat label="Live campaigns" value={whole(o.activeCampaigns)} hint={`${o.totalCampaigns} in total`} />
            <Stat label="Clips submitted" value={whole(o.totalClips)} hint={`${whole(o.clipsThisWeek)} in 7 days`} />
            <Stat label="Waiting for review" value={whole(o.pendingClips)} hint={reviewed ? `${Math.round((o.approvedClips / reviewed) * 100)}% approved` : "None reviewed"} />
            <Stat label="Approved views" value={compact(o.approvedViews)} hint={`${whole(o.approvedClips)} approved clips`} />
            <Stat label="Verified accounts" value={whole(o.verifiedAccounts)} hint={`${whole(o.pendingAccounts)} waiting`} />
            <Stat label="Owed to clippers" value={money(o.payoutsOwed)} hint={`${money(o.payoutsPaid)} paid`} />
          </div>
          <Panel title="Clips submitted per day" className="mt-4">
            <DailyColumns data={o.perDay} unit={["clip", "clips"]} />
          </Panel>
          <Panel title="Review and accounts" className="mt-4">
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
                { label: "Verified", value: o.verifiedAccounts, color: STATUS_COLORS.good },
                { label: "Waiting for bio code", value: o.pendingAccounts, color: STATUS_COLORS.waiting },
              ]}
            />
            <p className="mb-3 mt-6 text-[0.9rem] text-mute">Payouts</p>
            <SegmentBar
              label="Payouts"
              format={money}
              parts={[
                { label: "Paid", value: o.payoutsPaid, color: STATUS_COLORS.good },
                { label: "Owed", value: o.payoutsOwed, color: STATUS_COLORS.waiting },
              ]}
            />
          </Panel>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="Clips by campaign">
              <Bars rows={o.byCampaign.map((b) => ({ key: b.id, label: b.name, value: b.clips, detail: `${compact(b.views)} views`, href: `/admin/campaigns/${b.id}` }))} format={whole} empty="No clips yet." />
            </Panel>
            <Panel title="Clips by platform">
              <Bars rows={o.byPlatform.map((p) => ({ key: p.platform, label: platformInfo[p.platform].label, value: p.clips, detail: `${compact(p.views)} views` }))} format={whole} empty="No clips yet." />
            </Panel>
          </div>
          <Panel title="Latest clips to review" className="mt-4" pad={false} action={<Link href="/admin/clips?status=PENDING" className="text-[0.875rem] text-mute hover:text-bone">Review all</Link>}>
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
          <Panel title="Recently active on the site" className="mt-4" pad={false} action={<Link href="/admin/users" className="text-[0.875rem] text-mute hover:text-bone">All users</Link>}>
            <ul className="divide-y divide-line">
              {o.latestUsers.map((u) => (
                <li key={u.id}>
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-bone/[0.02]">
                    <Avatar src={u.avatarUrl} name={u.globalName || u.username} size={26} />
                    <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-bone">{u.globalName || u.username}</span>
                    <span className="text-[0.8rem] text-dim">{ago(u.updatedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </section>
      </div>
    </>
  );
}
