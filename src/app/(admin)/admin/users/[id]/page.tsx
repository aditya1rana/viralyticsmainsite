import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { isRemoved } from "@/lib/server/membership";
import { adminUser } from "@/lib/server/admin";
import { disconnectAccountAdminAction, reviewApplicationAction } from "@/app/actions/admin";
import { PageTitle, Panel, Stat, Stats, Table } from "@/components/app/Shell";
import { ghostButton } from "@/components/app/Cards";
import { LongTable } from "@/components/app/LongTable";
import { Fact, Facts, Handle } from "@/components/app/Rows";
import { ActionButton } from "@/components/admin/ActionButton";
import { DailyColumns } from "@/components/charts/Charts";
import { Avatar, Pill, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ago, compact, count, money, shortDate, whole } from "@/lib/format";
import { audienceLabel, nicheLabel, type PlatformKey } from "@/lib/platforms";
import { accountLabel } from "@/lib/identity";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "User" };

export default async function UserPage({ params }: PageProps<"/admin/users/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const data = await adminUser(id);
  if (!data) notFound();
  const { user, member, accounts, payouts, perCampaign, applications, recent, perDay } = data;
  const name = user.globalName || user.username;
  const sum = (f: (c: (typeof perCampaign)[number]) => number) => perCampaign.reduce((n, c) => n + f(c), 0);
  const approved = sum((c) => c.approved);
  const rejected = sum((c) => c.rejected);
  const paid = payouts.filter((p) => p.status === "COMPLETED").reduce((n, p) => n + Number(p.amount), 0);
  const owed = payouts.filter((p) => p.status === "PENDING" || p.status === "PROCESSING").reduce((n, p) => n + Number(p.amount), 0);
  const earned = sum((c) => c.estimated);
  const verified = accounts.filter((a) => a.status === "VERIFIED");

  return (
    <>
      <PageTitle
        title={name}
        back={{ href: "/admin/users", label: "Clippers" }}
        sub={
          <span className="flex items-center gap-3">
            <Avatar src={user.avatarUrl} name={name} size={44} />
            <span>
              @{user.username}, {accountLabel(user.id)}
            </span>
          </span>
        }
        action={
          <Link href={`/admin/clips?user=${user.id}`} className={ghostButton}>
            Review their clips
          </Link>
        }
      />

      <Stats className="grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Estimated earnings" value={money(earned, "USD", { cents: true })} />
        <Stat label="Paid out" value={money(paid)} hint={owed ? `${money(owed)} pending` : "Nothing pending"} />
        <Stat label="Clips" value={whole(sum((c) => c.clips))} hint={`${approved} approved, ${sum((c) => c.pending)} in review`} />
        <Stat label="Approval rate" value={approved + rejected ? `${Math.round((approved / (approved + rejected)) * 100)}%` : "None yet"} hint={`${rejected} rejected`} />
        <Stat label="Approved views" value={compact(sum((c) => c.approvedViews))} hint={`${compact(sum((c) => c.views))} total`} />
        <Stat label="Followers" value={compact(verified.reduce((n, a) => n + (a.followers ?? 0), 0))} hint={count(verified.length, "verified account", "verified accounts")} />
      </Stats>

      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <Panel title="Clips submitted, last 30 days" className="xl:col-span-8">
          <DailyColumns data={perDay} unit={["clip", "clips"]} />
        </Panel>
        <Panel title="Activity" className="xl:col-span-4">
          <Facts>
            <Fact k="First seen">{shortDate(user.createdAt)}</Fact>
            <Fact k="Last active">
              {ago(user.updatedAt)}, {shortDate(user.updatedAt)}
            </Fact>
            <Fact k="Discord account made">{shortDate(user.accountCreatedAt)}</Fact>
            <Fact k="In the server">{member ? (member.hasLeft ? `Left ${member.leftAt ? shortDate(member.leftAt) : ""}` : `Since ${shortDate(member.createdAt)}`) : "Never joined"}</Fact>
            {member && (
              <Fact k="Verification">
                <StatusPill status={member.verificationStatus} />
              </Fact>
            )}
            {member?.isAltFlagged && (
              <Fact k="Alt account">
                <Pill tone="bad">Flagged{member.altOf ? ` (of ${member.altOf})` : ""}</Pill>
              </Fact>
            )}
            {member && (
              <Fact k="Level">
                {member.level} ({whole(member.totalXp)} XP)
              </Fact>
            )}
            {member && <Fact k="Invites">{whole(member.totalInvites)}</Fact>}
          </Facts>
        </Panel>

        <Panel title="Campaigns" className="xl:col-span-12">
          {perCampaign.length ? (
            <Table head={["Campaign", "Status", ">Approved clips", ">In review", ">Approved views", ">Earned"]}>
              {perCampaign.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/campaigns/${c.id}`} className="hit text-bone transition-colors hover:text-signal">
                      {c.name}
                    </Link>
                  </td>
                  <td data-l="Status">
                    <StatusPill status={c.status} />
                  </td>
                  <td data-l="Approved clips" className="text-right">
                    <Link href={`/admin/clips?user=${user.id}&campaign=${c.id}`} className="hit transition-colors hover:text-signal">
                      {c.approved} of {c.clips}
                    </Link>
                  </td>
                  <td data-l="In review" className="text-right">
                    {c.pending}
                  </td>
                  <td data-l="Views" className="text-right">
                    {compact(c.approvedViews)}
                  </td>
                  <td data-l="Earned" className="text-right text-bone">
                    {money(c.estimated, c.currency, { cents: true })}
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <p className="text-mute">No clips yet.</p>
          )}
        </Panel>

        <Panel title="Connected accounts" className="xl:col-span-6">
          {accounts.length ? (
            <ul data-dm className="dm-list">
              {accounts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3.5 last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <Handle href={a.profileUrl} platform={a.platform as PlatformKey} handle={a.handle} />
                    <p className="mt-0.5 text-[0.9rem] text-dim">
                      {[a.followers != null ? `${compact(a.followers)} followers` : null, a.niche ? nicheLabel(a.niche) : null, a.audience ? audienceLabel(a.audience) : null].filter(Boolean).join(", ") || "No details yet"}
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
            <p className="text-mute">No accounts connected.</p>
          )}
        </Panel>

        <Panel title="Latest clips" action={recent.length > 0 && <Link href={`/admin/clips?user=${user.id}`}>All clips</Link>} className="xl:col-span-6">
          {recent.length ? (
            <ul data-dm className="dm-list">
              {recent.map((s) => (
                <li key={s.id} className="border-b border-line last:border-b-0">
                  <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="group flex min-h-14 items-center gap-3.5 py-3">
                    <PlatformGlyph platform={s.platform as PlatformKey} className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-bone transition-colors group-hover:text-signal">{s.campaign.name}</span>
                      <span className="block text-[0.9rem] text-dim">
                        #{s.shortId}, {ago(s.createdAt)}
                      </span>
                    </span>
                    <span className="tabular-nums text-mute">{compact(s.viewsCount)} views</span>
                    <StatusPill status={s.status} />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-mute">No clips yet.</p>
          )}
        </Panel>

        <Panel title="Campaign applications" className="xl:col-span-6">
          {applications.length ? (
            <ul data-dm className="dm-list">
              {applications.map((app) => (
                <li key={app.id} className="border-b border-line py-4 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                    <Link href={`/admin/campaigns/${app.campaign.id}`} className="hit text-bone transition-colors hover:text-signal">
                      {app.campaign.name}
                    </Link>
                    <span className="flex items-center gap-2.5 text-[0.9rem] text-dim">
                      Applied {shortDate(app.createdAt)} <StatusPill status={app.status} label={isRemoved(app.reviewedBy) ? "Removed" : undefined} />
                    </span>
                  </div>
                  {app.accounts.length > 0 ? (
                    <ul className="mt-2.5 space-y-2">
                      {app.accounts.map((x) => (
                        <li key={x.id} className="flex min-h-9 flex-wrap items-center gap-2.5 text-[0.9375rem]">
                          <PlatformGlyph platform={x.account.platform as PlatformKey} className="h-4 w-4" />
                          <span className="text-bone">@{x.account.handle}</span>
                          {x.account.followers != null && <span className="text-dim">{compact(x.account.followers)} followers</span>}
                          <StatusPill status={x.status} />
                          {x.status === "PENDING" && (
                            <span className="ml-auto flex gap-2">
                              <ActionButton action={reviewApplicationAction} fields={{ id: x.id, decision: "APPROVED" }} variant="primary">
                                Approve
                              </ActionButton>
                              <ActionButton action={reviewApplicationAction} fields={{ id: x.id, decision: "REJECTED" }} variant="danger">
                                Decline
                              </ActionButton>
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-[0.9rem] text-dim">Joined without accounts.</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-mute">No applications.</p>
          )}
        </Panel>

        <Panel title="Payouts" className="xl:col-span-6">
          {payouts.length ? (
            <LongTable head={["Date", "Campaign", "Method", "Status", ">Amount"]} first={50} more={`Show all ${whole(payouts.length)} payouts`}>
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap text-bone">{shortDate(p.createdAt)}</td>
                  <td data-l="Campaign" className="text-mute">
                    {p.campaign?.name ?? "General"}
                  </td>
                  <td data-l="Method" className="text-mute">
                    {p.paymentMethod ?? "Not set"}
                  </td>
                  <td data-l="Status">
                    <StatusPill status={p.status} />
                  </td>
                  <td data-l="Amount" className="text-right text-bone">
                    {money(Number(p.amount), p.currency, { cents: true })}
                  </td>
                </tr>
              ))}
            </LongTable>
          ) : (
            <p className="text-mute">No payouts yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
