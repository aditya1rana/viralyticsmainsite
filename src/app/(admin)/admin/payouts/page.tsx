import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminPayouts } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { payoutStatusAction } from "@/app/actions/admin";
import { PageTitle, Panel } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { PayoutForm } from "@/components/admin/PayoutForm";
import { Tabs } from "@/components/admin/Filters";
import { Avatar, StatusPill } from "@/components/earn/bits";
import { money, shortDate } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Payouts" };

const STATUSES = [["ALL", "All"], ["PENDING", "Pending"], ["PROCESSING", "Processing"], ["COMPLETED", "Paid"], ["FAILED", "Failed"]] as const;

export default async function Payouts({ searchParams }: PageProps<"/admin/payouts">) {
  await requireAdmin();
  const sp = (await searchParams) as { status?: string };
  const status = STATUSES.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [rows, campaigns] = await Promise.all([
    adminPayouts(status),
    db.campaign.findMany({ where: { guildId: guildId(), status: { not: "DRAFT" } }, select: { id: true, name: true }, orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <>
      <PageTitle
        title="Payouts"
        sub="Record what you've paid clippers. They see each payout and its status in their dashboard, and get a Discord DM when it's sent. Money itself is sent outside this site. Payout requests from clippers show up here as pending."
        action={
          <a href="/admin/payouts/export" className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
            Download CSV
          </a>
        }
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <div className="mb-4">
            <Tabs base="/admin/payouts" param="status" value={status} options={STATUSES} query={sp} />
          </div>
          <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
            <table className="dtable">
              <thead>
                <tr>
                  <th>Clipper</th>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th className="text-right">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/admin/users/${p.user.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                        <Avatar src={p.user.avatarUrl} name={p.user.globalName || p.user.username} size={26} />
                        <span>
                          <span className="block">{p.user.globalName || p.user.username}</span>
                          <span className="label block text-dim">
                            {shortDate(p.createdAt)}
                            {p.paymentMethod ? `, ${p.paymentMethod}` : ""}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="text-mute">{p.campaign?.name ?? "General"}</td>
                    <td>
                      <StatusPill status={p.status} />
                    </td>
                    <td className="text-right tabular-nums text-bone">{money(Number(p.amount), p.currency, { cents: true })}</td>
                    <td className="whitespace-nowrap text-right">
                      <span className="inline-flex gap-1.5">
                        {p.status === "PENDING" && <ActionButton action={payoutStatusAction} fields={{ id: p.id, status: "PROCESSING" }}>Processing</ActionButton>}
                        {(p.status === "PENDING" || p.status === "PROCESSING") && (
                          <>
                            <ActionButton action={payoutStatusAction} fields={{ id: p.id, status: "COMPLETED" }} variant="primary">
                              Mark paid
                            </ActionButton>
                            <ActionButton action={payoutStatusAction} fields={{ id: p.id, status: "CANCELLED" }} variant="danger" confirm="Cancel this payout?">
                              Cancel
                            </ActionButton>
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="px-5 py-12 text-center text-mute">No payouts here.</p>}
          </div>
        </div>
        <div className="xl:col-span-4">
          <Panel title="Add a payout">
            <PayoutForm campaigns={campaigns} />
          </Panel>
        </div>
      </div>
    </>
  );
}
