import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminApplications } from "@/lib/server/admin";
import { reviewApplicationAction } from "@/app/actions/admin";
import { PageTitle, Empty } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { RejectWithReason } from "@/components/admin/RejectWithReason";
import { Tabs } from "@/components/admin/Filters";
import { Avatar, PlatformGlyph } from "@/components/earn/bits";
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
      <div className="mb-4">
        <Tabs base="/admin/applications" param="status" value={status} options={STATUSES} query={{}} />
      </div>
      {rows.length ? (
        <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
          <table className="dtable">
            <thead>
              <tr>
                <th>Clipper</th>
                <th>Account</th>
                <th>Campaign</th>
                <th>Niche and audience</th>
                <th>Applied</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const u = r.application.user;
                return (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/admin/users/${u.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                        <Avatar src={u.avatarUrl} name={u.globalName || u.username} size={26} />
                        {u.globalName || u.username}
                      </Link>
                    </td>
                    <td>
                      <a href={r.account.profileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-bone hover:text-signal">
                        <PlatformGlyph platform={r.account.platform as PlatformKey} /> @{r.account.handle}
                      </a>
                      <span className="label text-dim">{r.account.followers != null ? `${compact(r.account.followers)} followers` : "Followers unknown"}</span>
                    </td>
                    <td className="text-mute">{r.application.campaign.name}</td>
                    <td className="label text-mute">
                      {nicheLabel(r.account.niche)}
                      <br />
                      {audienceLabel(r.account.audience)}
                    </td>
                    <td className="label text-dim">{ago(r.createdAt)}</td>
                    <td className="whitespace-nowrap text-right">
                      {status === "PENDING" ? (
                        <span className="inline-flex gap-1.5">
                          <ActionButton action={reviewApplicationAction} fields={{ id: r.id, decision: "APPROVED" }} variant="primary">
                            Approve
                          </ActionButton>
                          <RejectWithReason action={reviewApplicationAction} fields={{ id: r.id, decision: "REJECTED" }} label="Decline" placeholder="Why this account isn't accepted. The clipper sees this" />
                        </span>
                      ) : status === "APPROVED" ? (
                        <RejectWithReason action={reviewApplicationAction} fields={{ id: r.id, decision: "REJECTED" }} label="Revoke" placeholder="Why this account is removed. The clipper sees this" />
                      ) : (
                        <span className="inline-flex flex-col items-end gap-1">
                          <ActionButton action={reviewApplicationAction} fields={{ id: r.id, decision: "APPROVED" }}>
                            Approve
                          </ActionButton>
                          {r.application.reviewNote && <span className="label max-w-[16rem] whitespace-normal text-dim">Reason given: {r.application.reviewNote}</span>}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title={status === "PENDING" ? "No applications waiting" : "Nothing here"} />
      )}
    </>
  );
}
