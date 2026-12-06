import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminOverview } from "@/lib/server/admin";
import { discordOverview } from "@/lib/server/bot";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { Bars, DailyColumns } from "@/components/charts/Charts";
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
  const [o, d] = await Promise.all([adminOverview(), discordOverview()]);
  const todo = [
    { n: o.pendingClips, t: "clips waiting for review", href: "/admin/clips?status=PENDING" },
    { n: o.pendingApplications, t: "account applications to review", href: "/admin/applications" },
    { n: o.pendingAccounts, t: "accounts waiting for their bio code", href: "/admin/accounts?status=PENDING" },
    { n: d.ticketsOpen, t: "open tickets in Discord", href: "/admin/moderation?status=OPEN" },
  ];
  const reviewed = o.approvedClips + o.rejectedClips;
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
          <Panel title="Joins and leaves per day" className="mt-4">
            <DailyColumns data={d.joins} unit="joined" />
            <p className="mb-2 mt-5 text-[0.85rem] text-mute">Left</p>
            <DailyColumns data={d.leaves} unit="left" height={90} />
          </Panel>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="Top inviters" pad={false}>
              {d.topInviters.length ? (
                <ul className="divide-y divide-line">
                  {d.topInviters.map((m) => (
                    <li key={m.user.id}>
                      <Link href={`/admin/members/${m.user.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-bone/[0.02]">
                        <Avatar src={m.user.avatarUrl} name={m.user.globalName || m.user.username} size={26} />
                        <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-bone">{m.user.globalName || m.user.username}</span>
                        <span className="tabular-nums text-bone">{whole(m.totalInvites)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-mute">No invites tracked yet.</p>
              )}
            </Panel>
            <Panel title="Tickets by type" action={<Link href="/admin/moderation" className="text-[0.875rem] text-mute hover:text-bone">All tickets</Link>}>
              <Bars rows={d.ticketCats.map((t) => ({ key: t.category, label: TICKET_LABEL[t.category] ?? t.category, value: t.n }))} format={whole} empty="No tickets yet." />
            </Panel>
          </div>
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
            <DailyColumns data={o.perDay} unit="clips" />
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
