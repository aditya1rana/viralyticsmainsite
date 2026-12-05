import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminOverview } from "@/lib/server/admin";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ago, compact, money, whole } from "@/lib/format";
import { platformInfo } from "@/lib/platforms";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export default async function AdminHome() {
  await requireAdmin();
  const o = await adminOverview();
  const todo = [
    { n: o.pendingClips, t: "clips waiting for review", href: "/admin/clips?status=PENDING" },
    { n: o.pendingApplications, t: "account applications to review", href: "/admin/applications" },
    { n: o.pendingAccounts, t: "accounts waiting for their bio code", href: "/admin/accounts?status=PENDING" },
  ];
  const reviewed = o.approvedClips + o.rejectedClips;
  return (
    <>
      <PageTitle
        title="Overview"
        sub="Everything across campaigns, clips, people and payouts. The site and the bot share one database, so this matches what the bot sees."
        action={
          <Link href="/admin/campaigns/new" className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
            New campaign
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Live campaigns" value={whole(o.activeCampaigns)} hint={`${o.totalCampaigns} in total`} />
        <Stat label="Clips submitted" value={whole(o.totalClips)} hint={`${whole(o.clipsThisWeek)} in the last 7 days`} />
        <Stat label="Waiting for review" value={whole(o.pendingClips)} hint={reviewed ? `${Math.round((o.approvedClips / reviewed) * 100)}% approval rate` : "Nothing reviewed yet"} />
        <Stat label="Approved views" value={compact(o.approvedViews)} hint={`${whole(o.approvedClips)} approved clips`} />
        <Stat label="People in Discord" value={whole(o.members)} hint={`${whole(o.users)} people seen in total`} />
        <Stat label="Active today" value={whole(o.activeToday)} hint={`${whole(o.activeWeek)} in the last 7 days`} />
        <Stat label="Verified accounts" value={whole(o.verifiedAccounts)} hint={`${whole(o.pendingAccounts)} waiting for a code`} />
        <Stat label="Owed to clippers" value={money(o.payoutsOwed)} hint={`${money(o.payoutsPaid)} paid so far`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel title="Clips submitted per day" className="xl:col-span-8">
          <DailyColumns data={o.perDay} unit="clips" />
        </Panel>
        <Panel title="To do" className="xl:col-span-4">
          <ul className="space-y-1">
            {todo.map((t) => (
              <li key={t.t}>
                <Link href={t.href} className="flex items-center gap-4 rounded-xl p-2.5 transition-colors hover:bg-bone/[0.03]">
                  <span className={`display w-12 text-right text-[1.6rem] leading-none ${t.n ? "text-signal" : "text-dim"}`}>{t.n}</span>
                  <span className="text-[0.9375rem] text-bone">{t.t}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Clips by campaign" className="xl:col-span-6" action={<Link href="/admin/campaigns" className="text-[0.875rem] text-mute hover:text-bone">All campaigns</Link>}>
          <Bars rows={o.byCampaign.map((b) => ({ key: b.id, label: b.name, value: b.clips, detail: `${compact(b.views)} views`, href: `/admin/campaigns/${b.id}` }))} format={whole} empty="No clips yet." />
        </Panel>
        <Panel title="Clips by platform" className="xl:col-span-6">
          <Bars rows={o.byPlatform.map((p) => ({ key: p.platform, label: platformInfo[p.platform].label, value: p.clips, detail: `${compact(p.views)} views` }))} format={whole} empty="No clips yet." />
        </Panel>

        <Panel title="People joining the Discord per day" className="xl:col-span-8">
          <DailyColumns data={o.joins} unit="new members" />
        </Panel>
        <Panel title="Recently active" className="xl:col-span-4" pad={false} action={<Link href="/admin/users" className="text-[0.875rem] text-mute hover:text-bone">All users</Link>}>
          <ul className="divide-y divide-line">
            {o.latestUsers.map((u) => (
              <li key={u.id}>
                <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-bone/[0.02]">
                  <Avatar src={u.avatarUrl} name={u.globalName || u.username} size={28} />
                  <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-bone">{u.globalName || u.username}</span>
                  <span className="text-[0.8rem] text-dim">{ago(u.updatedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Latest clips to review"
          className="xl:col-span-12"
          pad={false}
          action={
            <Link href="/admin/clips?status=PENDING" className="text-[0.875rem] text-mute hover:text-bone">
              Review all
            </Link>
          }
        >
          {o.recent.length ? (
            <ul className="divide-y divide-line">
              {o.recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar src={s.user.avatarUrl} name={s.user.globalName || s.user.username} size={30} />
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
      </div>
    </>
  );
}
