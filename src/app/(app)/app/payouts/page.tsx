import { requireViewer } from "@/lib/server/auth";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { dashboard, myPayouts, MIN_PAYOUT_REQUEST, payoutRequestState } from "@/lib/server/clipper";
import { PayoutRequest } from "@/components/app/PayoutRequest";
import { Panel, Table } from "@/components/app/Shell";
import { Earned } from "@/components/app/Cards";
import { StatusPill } from "@/components/earn/bits";
import { compact, money, shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Earnings" };

export default async function PayoutsPage() {
  const viewer = await requireViewer("/app/payouts");
  const [rows, d, request] = await Promise.all([myPayouts(viewer.id), dashboard(viewer.id), payoutRequestState(viewer.id)]);
  const byCampaign = d.earnings.toSorted((a, b) => b.estimated - a.estimated);
  const usd = (n: number) => money(n, "USD", { cents: true });
  return (
    <>
      <h1 className="sr-only">Earnings</h1>
      <Earned d={d} label="You've earned" />

      <Panel title="Get paid" className="mt-14" hint={d.onHold > 0 ? `${usd(d.onHold)} more is waiting on analytics.` : undefined}>
        <PayoutRequest unpaid={request.unpaid} min={MIN_PAYOUT_REQUEST} waiting={request.waiting} lastMethod={request.lastMethod} />
        {d.waitingOnAnalytics.length > 0 && (
          <div className="mt-8">
            <p className="text-bone">Waiting on analytics</p>
            <p className="mt-0.5 text-[0.9375rem] text-mute">These pay once all your approved clips there have their analytics approved.</p>
            <ul className="mt-3 border-b border-line">
              {d.waitingOnAnalytics.map((w) => (
                <li key={w.campaignId} className="border-t border-line">
                  <Link href={`/app/campaigns/${w.campaignId}/submit?status=APPROVED`} className="group flex min-h-14 items-center gap-4 py-3 transition-colors hover:text-signal">
                    <span className="min-w-0 flex-1 truncate">{w.campaign}</span>
                    <span className="shrink-0 tabular-nums text-bone">{usd(w.estimated)}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-dim transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-1" aria-label="Upload analytics" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel title="By campaign" className="mt-14">
        {byCampaign.length ? (
          <Table head={["Campaign", ">Approved clips", ">Approved views", ">Earned"]}>
            {byCampaign.map((e) => (
              <tr key={e.campaignId}>
                <td>
                  <Link href={`/app/campaigns/${e.campaignId}/submit`} className="hit text-bone transition-colors hover:text-signal">
                    {e.campaign}
                  </Link>
                </td>
                <td data-l="Clips" className="text-right">{whole(e.clips)}</td>
                <td data-l="Views" className="text-right">{compact(e.views)}</td>
                <td data-l="Earned" className="text-right text-bone">{money(e.estimated, e.currency, { cents: true })}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <p className="text-mute">Approved clips show their earnings here.</p>
        )}
      </Panel>

      <Panel title="Payouts" className="mt-14">
        {rows.length ? (
          <Table head={["Campaign", "Date", "Method", "Status", ">Amount"]}>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="text-bone">{p.campaign?.name ?? "General"}</td>
                <td data-l="Date" className="whitespace-nowrap text-mute">{shortDate(p.processedAt ?? p.createdAt)}</td>
                <td data-l="Method" className="text-mute">{p.paymentMethod ?? "Not set"}</td>
                <td data-l="Status">
                  <StatusPill status={p.status} />
                </td>
                <td data-l="Amount" className="text-right text-bone">{money(Number(p.amount), p.currency, { cents: true })}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <p className="text-mute">No payouts yet. They show here once you&apos;ve asked for one.</p>
        )}
      </Panel>
    </>
  );
}
