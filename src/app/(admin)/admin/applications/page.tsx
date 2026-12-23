import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminApplications } from "@/lib/server/admin";
import { reviewApplicationAction } from "@/app/actions/admin";
import { PageTitle, Empty, Table } from "@/components/app/Shell";
import { Handle, Who } from "@/components/app/Rows";
import { ActionButton } from "@/components/admin/ActionButton";
import { RejectWithReason } from "@/components/admin/RejectWithReason";
import { Tabs } from "@/components/admin/Filters";
import { audienceLabel, nicheLabel, type PlatformKey } from "@/lib/platforms";
import { ago, compact } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Applications" };

const STATUSES = [["PENDING", "Waiting"], ["APPROVED", "Approved"], ["REJECTED", "Declined"]] as const;

export default async function Applications({ searchParams }: PageProps<"/admin/applications">) {
  await requireAdmin();
  const sp = (await searchParams) as { status?: string };
  const status = (STATUSES.find(([k]) => k === sp.status)?.[0] ?? "PENDING") as "PENDING";
  const rows = await adminApplications(status);
  return (
    <>
      <PageTitle title="Applications" sub="Accounts clippers want to use in campaigns that need staff approval." />
      <Tabs base="/admin/applications" param="status" value={status} options={STATUSES} query={{}} label="Filter applications" />
      <div className="mt-2">
        {rows.length ? (
          <Table head={["Clipper", "Account", "Campaign", "Niche and audience", "Applied", ">Decision"]}>
            {rows.map((r) => {
              const u = r.application.user;
              return (
                <tr key={r.id}>
                  <td>
                    <Who href={`/admin/users/${u.id}`} src={u.avatarUrl} name={u.globalName || u.username} />
                  </td>
                  <td data-l="Account">
                    <Handle href={r.account.profileUrl} platform={r.account.platform as PlatformKey} handle={r.account.handle} />
                    <span className="block text-[0.875rem] text-dim">{r.account.followers != null ? `${compact(r.account.followers)} followers` : "Followers unknown"}</span>
                  </td>
                  <td data-l="Campaign" className="text-mute">
                    <Link href={`/admin/campaigns/${r.application.campaign.id}`} className="hit transition-colors hover:text-bone">
                      {r.application.campaign.name}
                    </Link>
                  </td>
                  <td data-l="Niche and audience" className="text-mute">
                    {nicheLabel(r.account.niche)}
                    <span className="block text-[0.875rem] text-dim">{audienceLabel(r.account.audience)}</span>
                  </td>
                  <td data-l="Applied" className="whitespace-nowrap text-mute">
                    {ago(r.createdAt)}
                  </td>
                  <td className="text-right">
                    {status === "PENDING" ? (
                      <span className="flex flex-wrap gap-2 @min-[700px]:justify-end">
                        <ActionButton action={reviewApplicationAction} fields={{ id: r.id, decision: "APPROVED" }} variant="primary">
                          Approve
                        </ActionButton>
                        <RejectWithReason action={reviewApplicationAction} fields={{ id: r.id, decision: "REJECTED" }} label="Decline" placeholder="Why this account isn't accepted. The clipper sees this" />
                      </span>
                    ) : status === "APPROVED" ? (
                      <RejectWithReason action={reviewApplicationAction} fields={{ id: r.id, decision: "REJECTED" }} label="Revoke" placeholder="Why this account is removed. The clipper sees this" />
                    ) : (
                      <span className="flex flex-col gap-1.5 @min-[700px]:items-end">
                        <ActionButton action={reviewApplicationAction} fields={{ id: r.id, decision: "APPROVED" }}>
                          Approve
                        </ActionButton>
                        {r.application.reviewNote && <span className="block max-w-[22rem] text-[0.875rem] text-dim">Reason given: {r.application.reviewNote}</span>}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty title={status === "PENDING" ? "No applications waiting" : status === "APPROVED" ? "No approved applications" : "No declined applications"} />
        )}
      </div>
    </>
  );
}
