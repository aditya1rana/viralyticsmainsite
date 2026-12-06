import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { botLogs } from "@/lib/server/bot";
import { PageTitle, Pager } from "@/components/app/Shell";
import { qs } from "@/components/admin/Filters";
import { ago, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Activity log" };

const words = (a: string) => a.charAt(0) + a.slice(1).toLowerCase().replace(/_/g, " ");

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
      <PageTitle title="Activity log" sub={`${whole(data.total)} entries. Everything the bot records: verifications, moderation, clips, campaigns, payouts and settings changes.`} />
      <form className="mb-4 flex flex-wrap gap-2" action="/admin/logs">
        <select name="action" defaultValue={action} className="field !h-10 !w-auto" aria-label="Show">
          <option value="ALL">Everything</option>
          {data.actions.map((a) => (
            <option key={a.action} value={a.action}>
              {words(a.action)} ({whole(a.n)})
            </option>
          ))}
        </select>
        <button className="h-10 rounded-full border border-line-2 px-4 text-[0.9375rem] text-bone hover:border-bone/40">Show</button>
      </form>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>When</th>
              <th>What</th>
              <th>By</th>
              <th>Target</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap text-mute" title={r.createdAt.toISOString()}>
                  {ago(r.createdAt)}
                </td>
                <td className="whitespace-nowrap text-bone">{words(r.action)}</td>
                <td>
                  {r.actor ? (
                    <Link href={`/admin/members/${r.actor.id}`} className="text-bone hover:text-signal">
                      {r.actor.globalName || r.actor.username}
                    </Link>
                  ) : (
                    <span className="text-dim">The bot</span>
                  )}
                </td>
                <td className="font-mono text-[0.8rem] text-mute">{r.targetType ? `${r.targetType.toLowerCase()} ` : ""}{r.targetId ?? ""}</td>
                <td className="max-w-[420px] truncate text-mute">{r.reason ?? detail(r.metadata) ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.rows.length && <p className="px-5 py-10 text-center text-mute">Nothing logged.</p>}
      </div>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/logs", { action: action === "ALL" ? undefined : action, page: p })} />
    </>
  );
}
