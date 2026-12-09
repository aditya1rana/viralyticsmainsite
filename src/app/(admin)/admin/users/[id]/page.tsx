import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { adminUser } from "@/lib/server/admin";
import { disconnectAccountAdminAction, reviewApplicationAction } from "@/app/actions/admin";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { DailyColumns } from "@/components/charts/Charts";
import { Avatar, Pill, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ago, compact, money, shortDate, whole } from "@/lib/format";
import { audienceLabel, nicheLabel, type PlatformKey } from "@/lib/platforms";
import { accountLabel } from "@/lib/identity";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "User" };

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2.5 text-[0.9375rem] last:border-b-0">
      <dt className="text-mute">{k}</dt>
      <dd className="text-right text-bone">{v}</dd>
    </div>
  );
}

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
      <Link href="/admin/users" className="mb-4 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Users
      </Link>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <Avatar src={user.avatarUrl} name={name} size={64} />
        <div className="min-w-0 flex-1">
          <PageTitle title={name} sub={`@${user.username}, ${accountLabel(user.id)}`} />
        </div>
        <Link href={`/admin/clips?user=${user.id}`} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
          Review their clips
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Estimated earnings" value={money(earned, "USD", { cents: true })} />
        <Stat label="Paid out" value={money(paid)} hint={owed ? `${money(owed)} pending` : "Nothing pending"} />
        <Stat label="Clips" value={whole(sum((c) => c.clips))} hint={`${approved} approved, ${sum((c) => c.pending)} in review`} />
        <Stat label="Approval rate" value={approved + rejected ? `${Math.round((approved / (approved + rejected)) * 100)}%` : "None yet"} hint={`${rejected} rejected`} />
        <Stat label="Approved views" value={compact(sum((c) => c.approvedViews))} hint={`${compact(sum((c) => c.views))} total`} />
        <Stat label="Followers" value={compact(verified.reduce((n, a) => n + (a.followers ?? 0), 0))} hint={`${verified.length} verified accounts`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel title="Activity" className="xl:col-span-4">
          <dl>
            <Fact k="First seen" v={shortDate(user.createdAt)} />
            <Fact k="Last active" v={`${ago(user.updatedAt)}, ${shortDate(user.updatedAt)}`} />
            <Fact k="Discord account made" v={shortDate(user.accountCreatedAt)} />
            <Fact k="In the server" v={member ? (member.hasLeft ? `Left ${member.leftAt ? shortDate(member.leftAt) : ""}` : `Since ${shortDate(member.createdAt)}`) : "Never joined"} />
            {member && <Fact k="Verification" v={<StatusPill status={member.verificationStatus} />} />}
            {member?.isAltFlagged && <Fact k="Alt account" v={<Pill tone="bad">Flagged{member.altOf ? ` (of ${member.altOf})` : ""}</Pill>} />}
            {member && <Fact k="Level" v={`${member.level} (${whole(member.totalXp)} XP)`} />}
            {member && <Fact k="Invites" v={whole(member.totalInvites)} />}
          </dl>
        </Panel>
        <Panel title="Clips submitted, last 30 days" className="xl:col-span-8">
          <DailyColumns data={perDay} unit={["clip", "clips"]} />
        </Panel>

        <Panel title="Campaigns" className="xl:col-span-7" pad={false}>
          {perCampaign.length ? (
            <div className="overflow-x-auto">
              <table className="dtable">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th className="text-right">Approved / clips</th>
                    <th className="text-right">In review</th>
                    <th className="text-right">Views</th>
                    <th className="text-right">Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {perCampaign.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/admin/campaigns/${c.id}`} className="flex items-center gap-2 text-bone hover:text-signal">
                          <span className="truncate">{c.name}</span>
                          <StatusPill status={c.status} />
                        </Link>
                      </td>
                      <td className="text-right tabular-nums">
                        <Link href={`/admin/clips?user=${user.id}&campaign=${c.id}`} className="hover:text-signal">
                          {c.approved}/{c.clips}
                        </Link>
                      </td>
                      <td className="text-right tabular-nums">{c.pending}</td>
                      <td className="text-right tabular-nums">{compact(c.approvedViews)}</td>
                      <td className="text-right tabular-nums text-bone">{money(c.estimated, c.currency, { cents: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-8 text-center text-mute">No clips yet.</p>
          )}
        </Panel>

        <Panel title="Connected accounts" className="xl:col-span-5" pad={false}>
          {accounts.length ? (
            <ul className="divide-y divide-line">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <PlatformGlyph platform={a.platform as PlatformKey} />
                  <div className="min-w-0 flex-1">
                    <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-bone hover:text-signal">
                      @{a.handle} <ExternalLink className="h-3 w-3" aria-hidden />
                    </a>
                    <p className="text-[0.8rem] text-dim">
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
            <p className="px-5 py-8 text-center text-mute">No accounts connected.</p>
          )}
        </Panel>

        <Panel title="Campaign applications" className="xl:col-span-7" pad={false}>
          {applications.length ? (
            <ul className="divide-y divide-line">
              {applications.map((app) => (
                <li key={app.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/admin/campaigns/${app.campaign.id}`} className="text-bone hover:text-signal">
                      {app.campaign.name}
                    </Link>
                    <span className="flex items-center gap-2 text-[0.8rem] text-dim">
                      Applied {shortDate(app.createdAt)} <StatusPill status={app.status} />
                    </span>
                  </div>
                  {app.accounts.length > 0 ? (
                    <ul className="mt-2.5 space-y-1.5">
                      {app.accounts.map((x) => (
                        <li key={x.id} className="flex flex-wrap items-center gap-2.5 text-[0.9rem]">
                          <PlatformGlyph platform={x.account.platform as PlatformKey} className="h-3.5 w-3.5" />
                          <span className="text-bone">@{x.account.handle}</span>
                          {x.account.followers != null && <span className="text-dim">{compact(x.account.followers)}</span>}
                          <StatusPill status={x.status} />
                          {x.status === "PENDING" && (
                            <span className="ml-auto flex gap-1.5">
                              <ActionButton action={reviewApplicationAction} fields={{ id: x.id, decision: "APPROVED" }}>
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
                    <p className="mt-1 text-[0.85rem] text-dim">Joined without accounts.</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-mute">No applications.</p>
          )}
        </Panel>

        <Panel title="Latest clips" className="xl:col-span-5" pad={false}>
          {recent.length ? (
            <ul className="divide-y divide-line">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <PlatformGlyph platform={s.platform as PlatformKey} />
                  <div className="min-w-0 flex-1">
                    <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="block truncate text-[0.9375rem] text-bone hover:text-signal">
                      {s.campaign.name}
                    </a>
                    <p className="text-[0.8rem] text-dim">
                      {s.shortId}, {ago(s.createdAt)}
                    </p>
                  </div>
                  <span className="tabular-nums text-mute">{compact(s.viewsCount)}</span>
                  <StatusPill status={s.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-mute">No clips yet.</p>
          )}
        </Panel>

        <Panel title="Payouts" pad={false} className="xl:col-span-12">
          {payouts.length ? (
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
                  {payouts.map((p) => (
                    <tr key={p.id}>
                      <td>{shortDate(p.createdAt)}</td>
                      <td className="text-mute">{p.campaign?.name ?? "General"}</td>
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
            <p className="px-5 py-8 text-center text-mute">No payouts yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
