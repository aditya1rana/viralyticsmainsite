import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminUsers, USER_FILTERS, USER_SORTS } from "@/lib/server/admin";
import { PageTitle, Pager } from "@/components/app/Shell";
import { Tabs, qs } from "@/components/admin/Filters";
import { Avatar, Pill } from "@/components/earn/bits";
import { ago, compact, money, shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Users" };

export default async function Users({ searchParams }: PageProps<"/admin/users">) {
  await requireAdmin();
  const sp = (await searchParams) as { q?: string; page?: string; filter?: string; sort?: string };
  const data = await adminUsers({ q: sp.q, page: Number(sp.page) || 1, filter: sp.filter, sort: sp.sort });
  const query = { q: sp.q, filter: data.filter === "all" ? undefined : data.filter, sort: data.sort === "active" ? undefined : data.sort };
  return (
    <>
      <PageTitle title="Users" sub={`${whole(data.total)} people match. Everyone who has signed in here or used the bot, with their server status, accounts, clips and earnings.`} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs base="/admin/users" param="filter" value={data.filter === "all" ? "ALL" : data.filter} options={Object.entries(USER_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)} query={query} />
        <form className="flex flex-wrap gap-2" action="/admin/users">
          {query.filter && <input type="hidden" name="filter" value={query.filter} />}
          <select name="sort" defaultValue={data.sort} className="field !h-10 !w-auto" aria-label="Sort by">
            {Object.entries(USER_SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input name="q" defaultValue={sp.q} placeholder="Name or Discord id" className="field !h-10 !w-56" />
          <button className="h-10 rounded-full border border-line-2 px-4 text-[0.9375rem] text-bone hover:border-bone/40">Apply</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>User</th>
              <th>Server</th>
              <th>Last active</th>
              <th className="text-right">Accounts</th>
              <th className="text-right">Approved / clips</th>
              <th className="text-right">Approved views</th>
              <th className="text-right">Earned</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/admin/users/${r.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                    <Avatar src={r.avatarUrl} name={r.globalName || r.username} size={30} />
                    <span className="min-w-0">
                      <span className="block truncate">{r.globalName || r.username}</span>
                      <span className="block text-[0.8rem] text-dim">@{r.username}</span>
                    </span>
                  </Link>
                </td>
                <td>
                  {r.joined == null ? <Pill>Never joined</Pill> : r.hasLeft ? <Pill tone="bad">Left</Pill> : <Pill tone="live">Since {shortDate(r.joined)}</Pill>}
                </td>
                <td className="whitespace-nowrap text-mute" title={new Date(r.lastActive).toISOString()}>
                  {ago(r.lastActive)}
                </td>
                <td className="text-right tabular-nums">
                  {r.accounts}
                  {r.followers > 0 && <span className="block text-[0.8rem] text-dim">{compact(r.followers)} followers</span>}
                </td>
                <td className="text-right tabular-nums">
                  {r.approved}/{r.clips}
                </td>
                <td className="text-right tabular-nums">{compact(r.views)}</td>
                <td className="text-right tabular-nums text-bone">{money(r.earned, "USD", { cents: true })}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.rows.length && <p className="px-5 py-12 text-center text-mute">No one matches.</p>}
      </div>
      <p className="mt-3 text-[0.8rem] text-dim">Last active is the last time this person&apos;s record changed, from signing in here or from the bot.</p>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/users", { ...query, page: p })} />
    </>
  );
}
