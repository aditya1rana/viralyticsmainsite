import { requireViewer } from "@/lib/server/auth";
import { myPayouts } from "@/lib/server/clipper";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { StatusPill } from "@/components/earn/bits";
import { money, shortDate } from "@/lib/format";

export const metadata = { title: "Payouts" };

export default async function PayoutsPage() {
  const viewer = await requireViewer("/app/payouts");
  const rows = await myPayouts(viewer.id);
  const sum = (s: string[]) => rows.filter((r) => s.includes(r.status)).reduce((n, r) => n + Number(r.amount), 0);
  return (
    <>
      <PageTitle title="Payouts" sub="Money the Viralytics team has sent or is about to send you. Questions about a payout go to a support ticket in Discord." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Paid" value={money(sum(["COMPLETED"]))} />
        <Stat label="On the way" value={money(sum(["PENDING", "PROCESSING"]))} />
        <Stat label="Payouts" value={String(rows.length)} />
      </div>
      <Panel pad={false}>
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
                    <td className="text-mute">{p.paymentMethod ?? "–"}</td>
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
