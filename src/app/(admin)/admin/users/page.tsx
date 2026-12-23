import { requireAdmin } from "@/lib/server/auth";
import { adminUsers, USER_FILTERS, USER_SORTS } from "@/lib/server/admin";
import { Empty, Note, PageTitle, Pager, Table } from "@/components/app/Shell";
import { Who } from "@/components/app/Rows";
import { FilterRow, Tabs, qs, searchButton, searchForm } from "@/components/admin/Filters";
import { ago, compact, count, money, shortDate } from "@/lib/format";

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
      <PageTitle title="Clippers" sub={`${count(data.total, "person matches", "people match")}. Everyone who has signed in here or used the bot, with their server status, accounts, clips and earnings.`} />
      <FilterRow>
        <Tabs base="/admin/users" param="filter" value={data.filter === "all" ? "ALL" : data.filter} options={Object.entries(USER_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)} query={query} label="Filter clippers" />
        <form className={searchForm} action="/admin/users">
          {query.filter && <input type="hidden" name="filter" value={query.filter} />}
          <select name="sort" defaultValue={data.sort} className="field !w-auto" aria-label="Sort by">
            {Object.entries(USER_SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input name="q" defaultValue={sp.q} placeholder="Name or Discord id" aria-label="Name or Discord id" className="field" />
          <button className={searchButton}>Search</button>
        </form>
      </FilterRow>
      {data.rows.length ? (
        <Table head={["Clipper", "Server", "Last active", ">Accounts", ">Approved clips", ">Approved views", ">Earned"]} wide>
          {data.rows.map((r) => (
            <tr key={r.id}>
              <td>
                <Who href={`/admin/users/${r.id}`} src={r.avatarUrl} name={r.globalName || r.username} sub={`@${r.username}`} />
              </td>
              <td data-l="Server">{r.joined == null ? <span className="text-dim">Never joined</span> : r.hasLeft ? <span className="text-[#ff9a80]">Left</span> : <span className="text-mute">Since {shortDate(r.joined)}</span>}</td>
              <td data-l="Last active" className="whitespace-nowrap text-mute" title={new Date(r.lastActive).toISOString()}>
                {ago(r.lastActive)}
              </td>
              <td data-l="Accounts" className="text-right">
                {r.accounts}
                {r.followers > 0 && <span className="block text-[0.875rem] text-dim">{compact(r.followers)} followers</span>}
              </td>
              <td data-l="Approved clips" className="text-right">
                {r.approved} of {r.clips}
              </td>
              <td data-l="Approved views" className="text-right">
                {compact(r.views)}
              </td>
              <td data-l="Earned" className="text-right text-bone">
                {money(r.earned, "USD", { cents: true })}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No one matches">Try another name, or a different filter.</Empty>
      )}
      <Note>Last active is the last time this person&apos;s record changed, from signing in here or from the bot.</Note>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/users", { ...query, page: p })} />
    </>
  );
}
