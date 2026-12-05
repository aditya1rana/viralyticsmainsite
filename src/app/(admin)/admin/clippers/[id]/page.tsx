import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { adminClipper } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { disconnectAccountAdminAction } from "@/app/actions/admin";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { compact, money, shortDate, whole } from "@/lib/format";
import { nicheLabel, type PlatformKey } from "@/lib/platforms";

export const metadata = { title: "Clipper" };

export default async function ClipperPage({ params }: PageProps<"/admin/clippers/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const data = await adminClipper(id);
  if (!data) notFound();
  const { user, member, accounts, payouts, byCampaign } = data;
  const campaignIds = [...new Set(byCampaign.map((r) => r.campaignId))];
  const campaigns = await db.campaign.findMany({ where: { id: { in: campaignIds } }, select: { id: true, name: true, cpmRate: true, payPerApproved: true, currency: true } });
  const perCampaign = campaigns.map((c) => {
    const rows = byCampaign.filter((r) => r.campaignId === c.id);
    const approved = rows.find((r) => r.status === "APPROVED");
    const views = approved?._sum.viewsCount ?? 0;
    return {
      ...c,
      clips: rows.reduce((n, r) => n + r._count._all, 0),
      approved: approved?._count._all ?? 0,
      views,
      earned: (views / 1000) * Number(c.cpmRate ?? 0) + (approved?._count._all ?? 0) * Number(c.payPerApproved ?? 0),
    };
  });
  const name = user.globalName || user.username;
  const paid = payouts.filter((p) => p.status === "COMPLETED").reduce((n, p) => n + Number(p.amount), 0);
  const earned = perCampaign.reduce((n, c) => n + c.earned, 0);

  return (
    <>
      <Link href="/admin/clippers" className="mb-4 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Clippers
      </Link>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <Avatar src={user.avatarUrl} name={name} size={56} />
        <div className="flex-1">
          <PageTitle title={name} sub={`@${user.username}, Discord id ${user.id}. ${member ? `In the server since ${shortDate(member.createdAt)}.` : "Not in the server."}`} />
        </div>
        <Link href={`/admin/clips?user=${user.id}`} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
          All their clips
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Estimated earnings" value={money(earned)} />
        <Stat label="Paid out" value={money(paid)} />
        <Stat label="Clips" value={whole(perCampaign.reduce((n, c) => n + c.clips, 0))} hint={`${whole(perCampaign.reduce((n, c) => n + c.approved, 0))} approved`} />
        <Stat label="Approved views" value={compact(perCampaign.reduce((n, c) => n + c.views, 0))} />
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Accounts" pad={false}>
          {accounts.length ? (
            <ul className="divide-y divide-line">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <PlatformGlyph platform={a.platform as PlatformKey} />
                  <div className="min-w-0 flex-1">
                    <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-bone hover:text-signal">
                      @{a.handle} <ExternalLink className="h-3 w-3" aria-hidden />
                    </a>
                    <p className="label text-dim">
                      {a.followers != null ? `${compact(a.followers)} followers, ` : ""}
                      {nicheLabel(a.niche)}
                    </p>
                  </div>
                  <StatusPill status={a.status} />
                  {a.status !== "DISCONNECTED" && (
                    <ActionButton action={disconnectAccountAdminAction} fields={{ id: a.id }} variant="danger" confirm={`Disconnect @${a.handle}?`}>
                      Disconnect
                    </ActionButton>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-mute">No accounts connected.</p>
          )}
        </Panel>
        <Panel title="Campaigns" pad={false}>
          {perCampaign.length ? (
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
                {perCampaign.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/clips?user=${user.id}&campaign=${c.id}`} className="text-bone hover:text-signal">
                        {c.name}
                      </Link>
                    </td>
                    <td className="text-right tabular-nums">
                      {c.approved}/{c.clips}
                    </td>
                    <td className="text-right tabular-nums">{compact(c.views)}</td>
                    <td className="text-right tabular-nums text-bone">{money(c.earned, c.currency, { cents: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="px-5 py-8 text-center text-mute">No clips yet.</p>
          )}
        </Panel>
        <Panel title="Payouts" pad={false} className="xl:col-span-2">
          {payouts.length ? (
            <table className="dtable">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Campaign</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td>{shortDate(p.createdAt)}</td>
                    <td className="text-mute">{p.campaign?.name ?? "General"}</td>
                    <td className="text-mute">{p.paymentMethod ?? "–"}</td>
                    <td>
                      <StatusPill status={p.status} />
                    </td>
                    <td className="text-right tabular-nums text-bone">{money(Number(p.amount), p.currency, { cents: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="px-5 py-8 text-center text-mute">No payouts yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
