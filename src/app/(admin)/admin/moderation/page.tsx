import { requireAdmin } from "@/lib/server/auth";
import { botModCases, botTickets } from "@/lib/server/bot";
import { Empty, PageTitle, Panel, Pager, Table } from "@/components/app/Shell";
import { CaseRow, Who } from "@/components/app/Rows";
import { Tabs, qs } from "@/components/admin/Filters";
import { StatusPill } from "@/components/earn/bits";
import { ago, count, whole } from "@/lib/format";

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
      <Tabs base="/admin/moderation" param="status" value={status} options={STATUSES} query={query} label="Filter tickets" />
      <p className="mt-4 text-[0.9375rem] text-mute">{count(tickets.total, "ticket", "tickets")}</p>
      <div className="mt-2">
        {tickets.rows.length ? (
          <Table head={["Ticket", "Opened by", "Type", "Status", "Handled by", ">Messages", "Opened"]} wide>
            {tickets.rows.map((t) => (
              <tr key={t.id}>
                <td className="max-w-[320px] text-bone">
                  <span className="text-dim">#{t.number}</span> {t.subject}
                </td>
                <td data-l="Opened by">
                  <Who href={`/admin/members/${t.openedBy.id}`} src={t.openedBy.avatarUrl} name={t.openedBy.globalName || t.openedBy.username} size={24} />
                </td>
                <td data-l="Type" className="text-mute">
                  {CATEGORY[t.category] ?? t.category}
                </td>
                <td data-l="Status">
                  <StatusPill status={t.status} label={t.status === "CLOSED" ? "Closed" : undefined} />
                </td>
                <td data-l="Handled by" className="text-mute">
                  {t.claimedBy ? t.claimedBy.globalName || t.claimedBy.username : "Nobody yet"}
                </td>
                <td data-l="Messages" className="text-right">
                  {whole(t._count.messages)}
                </td>
                <td data-l="Opened" className="whitespace-nowrap text-mute">
                  {ago(t.createdAt)}
                  {t.transcriptUrl && (
                    <a href={t.transcriptUrl} target="_blank" rel="noopener noreferrer" className="hit block text-bone underline decoration-line-2 underline-offset-4 hover:text-signal">
                      Transcript
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty title={status === "OPEN" ? "No open tickets" : "No tickets here"} />
        )}
      </div>
      <Pager page={tickets.page} pages={tickets.pages} href={(p) => qs("/admin/moderation", { ...query, page: p })} />

      <Panel title={`Moderation cases (${whole(cases.total)})`} className="mt-16">
        {cases.rows.length ? (
          <ul data-dm className="dm-list">
            {cases.rows.map((c) => (
              <CaseRow
                key={c.id}
                n={c.caseNumber}
                action={c.action}
                target={{ href: `/admin/members/${c.target.id}`, name: c.target.globalName || c.target.username }}
                reason={c.reason}
                by={c.moderator.globalName || c.moderator.username}
                when={ago(c.createdAt)}
                active={c.isActive}
              />
            ))}
          </ul>
        ) : (
          <p className="text-mute">The bot hasn&apos;t recorded any moderation cases.</p>
        )}
      </Panel>
    </>
  );
}
