import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminOverview } from "@/lib/server/admin";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ago, compact, money, whole } from "@/lib/format";

export default async function AdminHome() {
  await requireAdmin();
  const o = await adminOverview();
  const todo = [
    { n: o.pendingClips, t: "clips waiting for review", href: "/admin/clips?status=PENDING" },
    { n: o.pendingApplications, t: "account applications to review", href: "/admin/applications" },
    { n: o.pendingAccounts, t: "accounts waiting for their bio code", href: "/admin/accounts?status=PENDING" },
  ];
  return (
    <>
      <PageTitle
        title="Overview"
        sub="Everything happening across campaigns, clippers and payouts. Changes here show up in the bot too, they share one database."
        action={
          <Link href="/admin/campaigns/new" className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
            New campaign
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Live campaigns" value={whole(o.activeCampaigns)} hint={`${o.totalCampaigns} in total`} />
        <Stat label="Clips this week" value={whole(o.clipsThisWeek)} hint={`${whole(o.totalClips)} all time`} />
        <Stat label="Approved views" value={compact(o.approvedViews)} />
        <Stat label="Clippers in Discord" value={whole(o.members)} hint={`${whole(o.verifiedAccounts)} verified accounts`} />
        <Stat label="Owed to clippers" value={money(o.payoutsOwed)} hint="Pending and processing payouts" />
        <Stat label="Paid out" value={money(o.payoutsPaid)} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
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
        <Panel
          title="Latest clips to review"
          className="xl:col-span-8"
          pad={false}
          action={
            <Link href="/admin/clips?status=PENDING" className="label text-mute hover:text-bone">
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
                    <p className="label flex items-center gap-2 text-dim">
                      <PlatformGlyph platform={s.platform} className="h-3 w-3" /> {ago(s.createdAt)}
                    </p>
                  </div>
                  <StatusPill status={s.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-mute">Nothing waiting. Nice.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
