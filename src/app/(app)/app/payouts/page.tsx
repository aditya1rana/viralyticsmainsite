import { requireViewer } from "@/lib/server/auth";
import Link from "next/link";
import { dashboard, myPayouts, MIN_PAYOUT_REQUEST, payoutRequestState } from "@/lib/server/clipper";
import { PayoutRequest } from "@/components/app/PayoutRequest";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { StatusPill } from "@/components/earn/bits";
import { compact, money, shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Earnings" };

export default async function PayoutsPage() {
  const viewer = await requireViewer("/app/payouts");
  const [rows, d, request] = await Promise.all([myPayouts(viewer.id), dashboard(viewer.id), payoutRequestState(viewer.id)]);
  const byCampaign = d.earnings.toSorted((a, b) => b.estimated - a.estimated);
  return (
    <>
      <PageTitle title="Earnings" sub="What your approved clips have earned, and the payouts the team has sent. Request your unpaid balance below; questions about a payout go to a support ticket in Discord." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total earned" value={money(d.estimated, "USD", { cents: true })} hint="Approved views at each campaign's rate" />
        <Stat label="Not paid yet" value={money(d.unpaid, "USD", { cents: true })} hint={d.onHold > 0 ? `Plus ${money(d.onHold, "USD", { cents: true })} waiting on analytics` : undefined} />
        <Stat label="On the way" value={money(d.owed, "USD", { cents: true })} hint="Pending and processing payouts" />
        <Stat label="Paid out" value={money(d.paid, "USD", { cents: true })} hint={`${rows.length} payout${rows.length === 1 ? "" : "s"}`} />
      </div>
      <Panel title="Get paid" className="mb-6">
        <PayoutRequest unpaid={request.unpaid} min={MIN_PAYOUT_REQUEST} waiting={request.waiting} lastMethod={request.lastMethod} />
        {d.waitingOnAnalytics.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[0.9375rem] text-bone">Waiting on analytics</p>
            <p className="mt-1 text-[0.9rem] text-mute">These campaigns pay once the analytics for all your approved clips there are approved.</p>
            <ul className="mt-3 space-y-2">
              {d.waitingOnAnalytics.map((w) => (
                <li key={w.campaignId}>
                  <Link href={`/app/campaigns/${w.campaignId}/submit?status=APPROVED`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5 text-[0.9375rem] hover:border-bone/30">
                    <span className="min-w-0 truncate text-bone">{w.campaign}</span>
                    <span className="shrink-0 tabular-nums text-mute">{money(w.estimated, "USD", { cents: true })}, upload analytics</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
      <Panel title="By campaign" pad={false} className="mb-6">
        {byCampaign.length ? (
          <div className="overflow-x-auto">
            <table className="dtable">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th className="text-right">Approved clips</th>
                  <th className="text-right">Approved views</th>
                  <th className="text-right">Earned</th>
                </tr>
              </thead>
              <tbody>
                {byCampaign.map((e) => (
                  <tr key={e.campaignId}>
                    <td>
                      <Link href={`/app/campaigns/${e.campaignId}?tab=mine`} className="text-bone hover:text-signal">
                        {e.campaign}
                      </Link>
                    </td>
                    <td className="text-right tabular-nums">{whole(e.clips)}</td>
                    <td className="text-right tabular-nums">{compact(e.views)}</td>
                    <td className="text-right tabular-nums text-bone">{money(e.estimated, e.currency, { cents: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-mute">Approved clips show their earnings here.</p>
        )}
      </Panel>
      <Panel title="Payouts" pad={false}>
        {rows.length ? (
          <div className="overflow-x-auto">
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
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap">{shortDate(p.processedAt ?? p.createdAt)}</td>
                    <td>{p.campaign?.name ?? "General"}</td>
                    <td className="text-mute">{p.paymentMethod ?? "Not set"}</td>
                    <td>
                      <StatusPill status={p.status} />
                    </td>
                    <td className="text-right tabular-nums text-bone">{money(Number(p.amount), p.currency, { cents: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-12 text-center text-mute">No payouts yet. They appear here once the team processes your approved clips.</p>
        )}
      </Panel>
    </>
  );
}
