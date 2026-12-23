import { requireAdmin } from "@/lib/server/auth";
import { adminPayouts } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { payoutStatusAction } from "@/app/actions/admin";
import { Empty, PageTitle, Panel } from "@/components/app/Shell";
import { ghostButton, primaryButton } from "@/components/app/Cards";
import { LongTable } from "@/components/app/LongTable";
import { Who } from "@/components/app/Rows";
import { ActionButton } from "@/components/admin/ActionButton";
import { PayoutForm } from "@/components/admin/PayoutForm";
import { Tabs } from "@/components/admin/Filters";
import { StatusPill } from "@/components/earn/bits";
import { money, shortDate, whole } from "@/lib/format";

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
          <>
            <a href="/admin/payouts/export" className={ghostButton}>
              Download CSV
            </a>
            <a href="#add" className={primaryButton}>
              Add a payout
            </a>
          </>
        }
      />
          <Tabs base="/admin/payouts" param="status" value={status} options={STATUSES} query={sp} label="Filter payouts" />
          <div className="mt-2">
            {rows.length ? (
              <LongTable head={["Clipper", "Campaign", "Status", ">Amount", ">Change"]} first={100} more={`Show all ${whole(rows.length)} payouts`}>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Who
                        href={`/admin/users/${p.user.id}`}
                        src={p.user.avatarUrl}
                        name={p.user.globalName || p.user.username}
                        sub={`${shortDate(p.createdAt)}${p.paymentMethod ? `, ${p.paymentMethod}` : ""}`}
                      />
                    </td>
                    <td data-l="Campaign" className="text-mute">
                      {p.campaign?.name ?? "General"}
                    </td>
                    <td data-l="Status">
                      <StatusPill status={p.status} />
                    </td>
                    <td data-l="Amount" className="text-right text-bone">
                      {money(Number(p.amount), p.currency, { cents: true })}
                    </td>
                    <td className="text-right">
                      {(p.status === "PENDING" || p.status === "PROCESSING") && (
                        <span className="flex flex-wrap gap-2 @min-[700px]:flex-nowrap @min-[700px]:justify-end">
                          <ActionButton action={payoutStatusAction} fields={{ id: p.id, status: "COMPLETED" }} variant="primary">
                            Mark paid
                          </ActionButton>
                          {p.status === "PENDING" && (
                            <ActionButton action={payoutStatusAction} fields={{ id: p.id, status: "PROCESSING" }}>
                              Processing
                            </ActionButton>
                          )}
                          <ActionButton action={payoutStatusAction} fields={{ id: p.id, status: "CANCELLED" }} variant="danger" confirm="Cancel this payout?">
                            Cancel
                          </ActionButton>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </LongTable>
            ) : (
              <Empty title="No payouts here">{status === "ALL" ? "Payout requests from clippers show up here as pending." : undefined}</Empty>
            )}
          </div>
      <Panel id="add" title="Add a payout" hint="For money you've sent or are about to send." className="mt-16 scroll-mt-24">
        <PayoutForm campaigns={campaigns} />
      </Panel>
    </>
  );
}
