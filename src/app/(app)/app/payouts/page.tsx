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
        <Stat label="Not paid yet" value={money(d.unpaid, "USD", { cents: true })} />
        <Stat label="On the way" value={money(d.owed, "USD", { cents: true })} hint="Pending and processing payouts" />
        <Stat label="Paid out" value={money(d.paid, "USD", { cents: true })} hint={`${rows.length} payout${rows.length === 1 ? "" : "s"}`} />
      </div>
      <Panel title="Get paid" className="mb-6">
        <PayoutRequest unpaid={request.unpaid} min={MIN_PAYOUT_REQUEST} waiting={request.waiting} lastMethod={request.lastMethod} />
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
