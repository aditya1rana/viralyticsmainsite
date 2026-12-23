import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminOverview } from "@/lib/server/admin";
import { discordOverview } from "@/lib/server/bot";
import { websiteOverview } from "@/lib/server/websiteClippers";
import { Group, PageTitle, Panel, Stat, Stats } from "@/components/app/Shell";
import { primaryButton } from "@/components/app/Cards";
import { PersonRow, Rows } from "@/components/app/Rows";
import { Num } from "@/components/app/Num";
import { Tabs } from "@/components/admin/Filters";
import { Bars, DailyColumns, LevelLine, SegmentBar, STATUS_COLORS } from "@/components/charts/Charts";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ago, compact, count, money, whole } from "@/lib/format";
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

const VIEWS = [["ALL", "Everything"], ["clips", "Clips and campaigns"], ["website", "Website"], ["discord", "Discord server"]] as const;

const nameOf = (u: { globalName: string | null; username: string }) => u.globalName || u.username;

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const { view } = (await searchParams) as { view?: string };
  const tab = VIEWS.find(([k]) => k === view)?.[0] ?? "ALL";
  // The page opens with everything on it; a tab leaves only its own part.
  const all = tab === "ALL";
  const part = all ? "mt-20" : "";
  const [o, d] = await Promise.all([adminOverview(), discordOverview()]);
  const todo = [
    { n: o.pendingClips, t: ["clip waiting for review", "clips waiting for review"], href: "/admin/clips?status=PENDING" },
    { n: o.pendingApplications, t: ["account application to review", "account applications to review"], href: "/admin/applications" },
    { n: o.pendingAccounts, t: ["account waiting for its bio code", "accounts waiting for their bio code"], href: "/admin/accounts?status=PENDING" },
    { n: d.ticketsOpen, t: ["open ticket in Discord", "open tickets in Discord"], href: "/admin/moderation?status=OPEN" },
  ];
  return (
    <>
      <PageTitle
        title="Overview"
        sub="Clips and campaigns, the website, then the Discord server. The site and the bot share one database, so this is what the bot sees."
        action={
          <Link href="/admin/campaigns/new" className={primaryButton}>
            New campaign
          </Link>
        }
      />

      {/* What needs someone, first and largest. */}
      <h2 className="mb-5 text-[0.9375rem] text-mute">To do</h2>
      <ul data-dm className="dm-list grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 lg:grid-cols-4" aria-label="To do">
        {todo.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="drule group block h-full pt-4">
              <span className={`display block text-[clamp(3.2rem,7vw,5.5rem)] ${t.n ? "text-signal" : "text-bone/25"}`} style={{ lineHeight: 0.95 }}>
                <Num value={whole(t.n)} />
              </span>
              <span className={`mt-3 block text-[0.9688rem] leading-snug transition-colors ${t.n ? "text-bone group-hover:text-signal" : "text-dim"}`}>{t.n === 1 ? t.t[0] : t.t[1]}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mb-12 mt-14">
        <Tabs base="/admin" param="view" value={tab} options={VIEWS} query={{}} label="What to show" />
      </div>

      {(all || tab === "clips") && <Clips o={o} className="" />}
      {(all || tab === "website") && <Website className={part} />}
      {(all || tab === "discord") && <Discord d={d} className={part} />}
    </>
  );
}

function Clips({ o, className }: { o: Awaited<ReturnType<typeof adminOverview>>; className: string }) {
  const reviewed = o.approvedClips + o.rejectedClips;
  const rate = reviewed ? `${Math.round((o.approvedClips / reviewed) * 100)}%` : null;
  return (
    <Group title="Clips and campaigns" sub="Every campaign, old ones included." action={<Link href="/admin/campaigns">All campaigns</Link>} className={className}>
      <Stats className="grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <Stat label="Live campaigns" value={whole(o.activeCampaigns)} hint={`${o.totalCampaigns} in total`} href="/admin/campaigns" />
        <Stat label="Clips submitted" value={whole(o.totalClips)} hint={`${whole(o.clipsThisWeek)} in 7 days`} href="/admin/clips" />
        <Stat label="Waiting for review" value={whole(o.pendingClips)} hint={rate ? `${rate} approved` : "None reviewed"} href="/admin/clips?status=PENDING" />
        <Stat label="Approved views" value={compact(o.approvedViews)} hint={count(o.approvedClips, "approved clip", "approved clips")} />
        <Stat label="Approval rate" value={rate ?? "None yet"} hint="of reviewed clips" />
        <Stat label="Owed to clippers" value={money(o.payoutsOwed)} hint={`${money(o.payoutsPaid)} paid so far`} href="/admin/payouts" />
        <Stat label="Verified accounts" value={whole(o.verifiedAccounts)} hint={`${whole(o.pendingAccounts)} waiting`} href="/admin/accounts" />
      </Stats>

      <Panel title="Clips submitted per day" className="mt-14">
        <DailyColumns data={o.perDay} unit={["clip", "clips"]} />
      </Panel>

      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-2">
        <Panel title="Clips by campaign">
          <Bars rows={o.byCampaign.map((b) => ({ key: b.id, label: b.name, value: b.clips, detail: `${compact(b.views)} views`, href: `/admin/campaigns/${b.id}` }))} format={whole} empty="No clips yet." />
        </Panel>
        <div className="space-y-14">
          <Panel title="Clips by platform">
            <Bars rows={o.byPlatform.map((p) => ({ key: p.platform, label: platformInfo[p.platform].label, value: p.clips, detail: `${compact(p.views)} views` }))} format={whole} empty="No clips yet." />
          </Panel>
          <Panel title="Review and accounts">
            <div className="space-y-8 [&_h3]:mb-3 [&_h3]:text-[0.9375rem] [&_h3]:text-mute">
              <div>
                <h3>Every clip, by review status</h3>
                <SegmentBar
                  label="Clips by review status"
                  parts={[
                    { label: "Approved", value: o.approvedClips, color: STATUS_COLORS.good },
                    { label: "Waiting", value: o.pendingClips, color: STATUS_COLORS.waiting },
                    { label: "Rejected", value: o.rejectedClips, color: STATUS_COLORS.bad },
                  ]}
                />
              </div>
              <div>
                <h3>Connected accounts</h3>
                <SegmentBar
                  label="Connected accounts"
                  parts={[
                    { label: "Verified", value: o.verifiedAccounts, color: STATUS_COLORS.good },
                    { label: "Waiting for bio code", value: o.pendingAccounts, color: STATUS_COLORS.waiting },
                  ]}
                />
              </div>
              <div>
                <h3>Payouts</h3>
                <SegmentBar
                  label="Payouts"
                  format={money}
                  parts={[
                    { label: "Paid", value: o.payoutsPaid, color: STATUS_COLORS.good },
                    { label: "Owed", value: o.payoutsOwed, color: STATUS_COLORS.waiting },
                  ]}
                />
              </div>
            </div>
          </Panel>
        </div>
        <Panel title="Latest clips to review" action={o.recent.length > 0 && <Link href="/admin/clips?status=PENDING">Review all</Link>}>
          {o.recent.length ? (
            <Rows>
              {o.recent.map((s) => (
                <PersonRow
                  key={s.id}
                  href={`/admin/clips?campaign=${s.campaignId}&status=${s.status}`}
                  src={s.user.avatarUrl}
                  name={nameOf(s.user)}
                  sub={s.campaign.name}
                  end={
                    <span className="flex items-center gap-2.5">
                      <StatusPill status={s.status} /> {ago(s.createdAt)} <PlatformGlyph platform={s.platform} className="h-4 w-4" />
                    </span>
                  }
                />
              ))}
            </Rows>
          ) : (
            <p className="text-mute">Nothing waiting.</p>
          )}
        </Panel>
        <Panel title="Recently active on the site" action={<Link href="/admin/users">All users</Link>}>
          <Rows>
            {o.latestUsers.map((u) => (
              <PersonRow key={u.id} href={`/admin/users/${u.id}`} src={u.avatarUrl} name={nameOf(u)} sub={`@${u.username}`} end={ago(u.updatedAt)} />
            ))}
          </Rows>
        </Panel>
      </div>
    </Group>
  );
}

async function Website({ className }: { className: string }) {
  const w = await websiteOverview();
  if (!w)
    return (
      <Group title="On the website" className={className}>
        <p className="text-mute">Website sign-ins aren&apos;t being recorded yet.</p>
      </Group>
    );
  return (
    <Group title="On the website" sub="Clippers who have signed in to the site, and the accounts they've connected." action={<Link href="/admin/website-clippers">All website clippers</Link>} className={className}>
      <Stats className="grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Clippers on the site" value={whole(w.people)} hint={`${whole(w.newWeek)} new in 7 days`} href="/admin/website-clippers" />
        <Stat label="Signed in, 7 days" value={whole(w.signedInWeek)} hint={`${whole(w.signedInNow)} signed in now`} href="/admin/logins" />
        <Stat label="Connected accounts" value={whole(w.verified)} hint={`${whole(w.pending)} waiting for the bio code`} href="/admin/accounts" />
        <Stat label="With an account" value={whole(w.withAccounts)} hint={`${whole(Math.max(0, w.people - w.withAccounts))} haven't connected one`} />
        <Stat label="In a campaign" value={whole(w.inCampaign)} hint="approved in at least one" />
        <Stat label="Sent clips" value={whole(w.withClips)} hint={`${whole(w.clips)} clips in all`} />
      </Stats>
      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-2">
        <Panel title="Newest on the website" action={<Link href="/admin/website-clippers">See all</Link>}>
          {w.newest.length ? (
            <Rows>
              {w.newest.map((u) => (
                <PersonRow key={u.id} href={`/admin/users/${u.id}`} src={u.avatarUrl} name={nameOf(u)} sub={u.accounts ? count(u.accounts, "account", "accounts") : "No account yet"} end={ago(u.first)} />
              ))}
            </Rows>
          ) : (
            <p className="text-mute">No one has signed in yet.</p>
          )}
        </Panel>
        <Panel title="Connected accounts by platform" action={<Link href="/admin/accounts">All accounts</Link>}>
          <Bars rows={w.platforms.map((p) => ({ key: p.platform, label: platformInfo[p.platform].label, value: p.n }))} format={whole} empty="No accounts connected yet." />
        </Panel>
      </div>
    </Group>
  );
}

function Discord({ d, className }: { d: Awaited<ReturnType<typeof discordOverview>>; className: string }) {
  const topValid = Math.max(0, ...d.topInviters.map((m) => m.valid));
  return (
    <Group title="Discord server" sub="Members, invites and tickets, from the bot." action={<Link href="/admin/members">All members</Link>} className={className}>
      <Stats className="grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Members now" value={whole(d.active)} hint={`${whole(d.left)} have left`} href="/admin/members" />
        <Stat label="Joined, 7 days" value={whole(d.joinedWeek)} hint={`${whole(d.leftWeek)} left`} />
        <Stat label="Verified" value={whole(d.verified)} hint={`${whole(d.unverified)} not yet`} />
        <Stat label="Invites" value={whole(d.invites.valid)} hint={`${whole(d.invites.fake)} fake, ${whole(d.invites.left)} left`} />
        <Stat label="Open tickets" value={whole(d.ticketsOpen)} hint={`${whole(d.ticketsClosed)} closed`} href="/admin/moderation" />
        <Stat label="Messages counted" value={compact(d.messages)} hint={`top level ${d.maxLevel}`} />
      </Stats>
      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-2">
        <Panel title="Members over the last 90 days">
          <LevelLine data={d.memberCount} unit={["member", "members"]} />
        </Panel>
        <Panel title="Joins and leaves per day">
          <DailyColumns data={d.joins} unit={["joined", "joined"]} height={130} />
          <div className="mt-7">
            <p className="mb-2 text-[0.9375rem] text-mute">Left</p>
            <DailyColumns data={d.leaves} unit={["left", "left"]} height={80} />
          </div>
        </Panel>
        <Panel title="Top inviters" hint="Valid = total + bonus - left - fake">
          {d.topInviters.length ? (
            <ol data-dm className="dm-list">
              {d.topInviters.map((m, i) => (
                <li key={m.user.id} className="border-b border-line last:border-b-0">
                  <Link href={`/admin/members/${m.user.id}`} className="group flex items-center gap-4 py-3.5">
                    <span className={`w-5 shrink-0 text-right text-[0.9375rem] tabular-nums ${i < 3 ? "text-signal" : "text-dim"}`}>{i + 1}</span>
                    <Avatar src={m.user.avatarUrl} name={nameOf(m.user)} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="truncate text-bone transition-colors group-hover:text-signal">{nameOf(m.user)}</span>
                        {m.user.globalName && <span className="truncate text-[0.875rem] text-dim">@{m.user.username}</span>}
                      </span>
                      <span className="mt-0.5 block text-[0.875rem] text-mute">
                        {whole(m.totalInvites)} total, {whole(m.bonusInvites)} bonus, {whole(m.leftInvites)} left, {whole(m.fakeInvites)} fake
                      </span>
                      <span className="mt-2 block h-1 bg-bone/[0.07]" aria-hidden>
                        <span className="dm-x block h-full bg-signal" style={{ width: `${topValid ? Math.max(2, (Math.max(0, m.valid) / topValid) * 100) : 0}%`, "--i": i } as React.CSSProperties} />
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="display block text-[1.6rem] leading-none tabular-nums text-bone">{whole(m.valid)}</span>
                      <span className="mt-1 block text-[0.8125rem] text-dim">{m.hasLeft ? "has left" : `joined ${ago(m.createdAt)}`}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-mute">No invites tracked yet.</p>
          )}
        </Panel>
        <div className="space-y-14">
          <Panel title="Tickets by type" action={<Link href="/admin/moderation">All tickets</Link>}>
            <Bars rows={d.ticketCats.map((t) => ({ key: t.category, label: TICKET_LABEL[t.category] ?? t.category, value: t.n }))} format={whole} empty="No tickets yet." />
          </Panel>
          <Panel title="Newest members">
            <Rows>
              {d.recentJoins.map((m) => (
                <PersonRow key={m.user.id} href={`/admin/members/${m.user.id}`} src={m.user.avatarUrl} name={nameOf(m.user)} sub={m.hasLeft ? "Has left" : `@${m.user.username}`} end={ago(m.createdAt)} />
              ))}
            </Rows>
          </Panel>
        </div>
      </div>
    </Group>
  );
}
