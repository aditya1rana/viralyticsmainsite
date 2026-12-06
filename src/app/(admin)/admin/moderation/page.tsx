import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { botModCases, botTickets } from "@/lib/server/bot";
import { PageTitle, Panel, Pager } from "@/components/app/Shell";
import { Tabs, qs } from "@/components/admin/Filters";
import { Avatar, StatusPill } from "@/components/earn/bits";
import { ago, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Tickets and moderation" };

const STATUSES = [
  ["ALL", "All tickets"],
  ["OPEN", "Open"],
  ["CLOSED", "Closed"],
] as const;

const CATEGORY: Record<string, string> = { SUPPORT: "Support", PAYMENT: "Payments", CAMPAIGN_HELP: "Campaign help", PARTNERSHIP: "Partnership", BUG_REPORT: "Bug report", OTHER: "Other" };

export default async function Moderation({ searchParams }: PageProps<"/admin/moderation">) {
  await requireAdmin();
  const sp = (await searchParams) as { status?: string; page?: string };
  const status = STATUSES.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [tickets, cases] = await Promise.all([botTickets({ status, page: Number(sp.page) || 1 }), botModCases()]);
  const query = { status: status === "ALL" ? undefined : status };
  return (
    <>
      <PageTitle title="Tickets and moderation" sub="Support tickets people opened in Discord, and every warning, mute, kick and ban the bot recorded." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs base="/admin/moderation" param="status" value={status} options={STATUSES} query={query} />
        <span className="text-[0.875rem] text-dim">{whole(tickets.total)} tickets</span>
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Opened by</th>
              <th>Type</th>
              <th>Status</th>
              <th>Handled by</th>
              <th className="text-right">Messages</th>
              <th>Opened</th>
            </tr>
          </thead>
          <tbody>
            {tickets.rows.map((t) => (
              <tr key={t.id}>
                <td className="max-w-[320px]">
                  <span className="text-dim tabular-nums">#{t.number}</span> <span className="text-bone">{t.subject}</span>
                </td>
                <td>
                  <Link href={`/admin/members/${t.openedBy.id}`} className="flex items-center gap-2 text-bone hover:text-signal">
                    <Avatar src={t.openedBy.avatarUrl} name={t.openedBy.globalName || t.openedBy.username} size={22} />
                    <span className="truncate">{t.openedBy.globalName || t.openedBy.username}</span>
                  </Link>
                </td>
                <td className="text-mute">{CATEGORY[t.category] ?? t.category}</td>
                <td>
                  <StatusPill status={t.status} />
                </td>
                <td className="text-mute">{t.claimedBy ? t.claimedBy.globalName || t.claimedBy.username : "Nobody yet"}</td>
                <td className="text-right tabular-nums">{whole(t._count.messages)}</td>
                <td className="whitespace-nowrap text-mute">
                  {ago(t.createdAt)}
                  {t.transcriptUrl && (
                    <a href={t.transcriptUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-bone underline underline-offset-4">
                      Transcript
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!tickets.rows.length && <p className="px-5 py-10 text-center text-mute">No tickets here.</p>}
      </div>
      <Pager page={tickets.page} pages={tickets.pages} href={(p) => qs("/admin/moderation", { ...query, page: p })} />

      <Panel title={`Moderation cases (${whole(cases.total)})`} className="mt-8" pad={false}>
        {cases.rows.length ? (
          <ul className="divide-y divide-line">
            {cases.rows.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[0.9375rem]">
                <span className="tabular-nums text-dim">#{c.caseNumber}</span>
                <span className="text-bone">{c.action.charAt(0) + c.action.slice(1).toLowerCase()}</span>
                <Link href={`/admin/members/${c.target.id}`} className="text-bone hover:text-signal">
                  {c.target.globalName || c.target.username}
                </Link>
                <span className="min-w-0 flex-1 truncate text-mute">{c.reason ?? "No reason given"}</span>
                {c.isActive && <StatusPill status="ACTIVE" />}
                <span className="text-[0.8rem] text-dim">
                  by {c.moderator.globalName || c.moderator.username}, {ago(c.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-mute">The bot hasn&apos;t recorded any moderation cases.</p>
        )}
      </Panel>
    </>
  );
}
