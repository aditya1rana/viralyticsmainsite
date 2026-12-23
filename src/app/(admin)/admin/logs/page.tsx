import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { botLogs } from "@/lib/server/bot";
import { Empty, PageTitle, Pager, Table } from "@/components/app/Shell";
import { qs, searchButton, searchForm } from "@/components/admin/Filters";
import { ago, count, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Activity log" };

/** "MOD_WARN" reads "Warn", "PAYOUT_COMPLETED" reads "Payout completed". */
const words = (a: string) => {
  const s = a.replace(/^MOD_/, "").toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** A short, readable line from the metadata the bot stored, without dumping raw JSON. */
function detail(meta: unknown) {
  if (!meta || typeof meta !== "object") return null;
  const parts = Object.entries(meta as Record<string, unknown>)
    .filter(([, v]) => v != null && (typeof v === "string" || typeof v === "number" || typeof v === "boolean"))
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${String(v).slice(0, 60)}`);
  return parts.length ? parts.join(", ") : null;
}

export default async function Logs({ searchParams }: PageProps<"/admin/logs">) {
  await requireAdmin();
  const sp = (await searchParams) as { action?: string; page?: string };
  const data = await botLogs({ action: sp.action, page: Number(sp.page) || 1 });
  const action = sp.action && data.actions.some((a) => a.action === sp.action) ? sp.action : "ALL";
  return (
    <>
      <PageTitle title="Activity log" sub={`${count(data.total, "entry", "entries")}. Everything the bot records: verifications, moderation, clips, campaigns, payouts and settings changes.`} />
      <form className={`${searchForm} mb-3`} action="/admin/logs">
        <select name="action" defaultValue={action} className="field !w-auto max-w-full flex-1 sm:flex-none" aria-label="Show">
          <option value="ALL">Everything</option>
          {data.actions.map((a) => (
            <option key={a.action} value={a.action}>
              {words(a.action)} ({whole(a.n)})
            </option>
          ))}
        </select>
        <button className={searchButton}>Show</button>
      </form>
      {data.rows.length ? (
        <Table head={["When", "What", "By", "Target", "Details"]}>
          {data.rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap text-mute" title={r.createdAt.toISOString()}>
                {ago(r.createdAt)}
              </td>
              <td data-l="What" className="text-bone">
                {words(r.action)}
              </td>
              <td data-l="By">
                {r.actor ? (
                  <Link href={`/admin/members/${r.actor.id}`} className="hit text-bone transition-colors hover:text-signal">
                    {r.actor.globalName || r.actor.username}
                  </Link>
                ) : (
                  <span className="text-dim">The bot</span>
                )}
              </td>
              <td data-l="Target" className="text-mute">
                {r.targetType && words(r.targetType)}
                {r.targetId && <span className="block break-all font-mono text-[0.875rem] text-dim">{r.targetId}</span>}
              </td>
              <td data-l="Details" className="max-w-[420px] break-words text-mute">
                {r.reason ?? detail(r.metadata)}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="Nothing logged" />
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/logs", { action: action === "ALL" ? undefined : action, page: p })} />
    </>
  );
}
