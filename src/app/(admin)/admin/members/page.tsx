import { requireAdmin } from "@/lib/server/auth";
import { botMembers, MEMBER_SORTS } from "@/lib/server/bot";
import { Empty, PageTitle, Pager, Table } from "@/components/app/Shell";
import { Who } from "@/components/app/Rows";
import { FilterRow, Tabs, qs, searchButton, searchForm } from "@/components/admin/Filters";
import { StatusPill } from "@/components/earn/bits";
import { ago, compact, count, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Members" };

const STATUSES = [
  ["ALL", "In the server"],
  ["VERIFIED", "Verified"],
  ["UNVERIFIED", "Not verified"],
  ["DENIED", "Denied"],
  ["LEFT", "Left"],
] as const;

const SORT_LABEL: Record<keyof typeof MEMBER_SORTS, string> = { joined: "Newest", xp: "Most XP", invites: "Most invites", messages: "Most messages", clips: "Most clips" };

export default async function Members({ searchParams }: PageProps<"/admin/members">) {
  await requireAdmin();
  const sp = (await searchParams) as { q?: string; page?: string; status?: string; sort?: string };
  const status = STATUSES.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const sort = sp.sort && sp.sort in MEMBER_SORTS ? sp.sort : "joined";
  const data = await botMembers({ q: sp.q, status, sort, page: Number(sp.page) || 1 });
  const query = { q: sp.q, status: status === "ALL" ? undefined : status, sort: sort === "joined" ? undefined : sort };
  return (
    <>
      <PageTitle title="Members" sub={`${count(data.total, "person matches", "people match")}. Everyone the bot tracks in the Discord server: verification, XP, invites and clips.`} />
      <FilterRow>
        <Tabs base="/admin/members" param="status" value={status} options={STATUSES} query={query} label="Filter members" />
        <form className={searchForm} action="/admin/members">
          {query.status && <input type="hidden" name="status" value={query.status} />}
          <select name="sort" defaultValue={sort} className="field !w-auto" aria-label="Sort by">
            {Object.entries(SORT_LABEL).map(([k, v]) => (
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
        <Table head={["Member", "Status", "Joined", ">Level", ">XP", ">Messages", ">Invites", ">Approved clips"]} wide>
          {data.rows.map((m) => (
            <tr key={m.id}>
              <td>
                <Who href={`/admin/members/${m.userId}`} src={m.user.avatarUrl} name={m.user.globalName || m.user.username} sub={`@${m.user.username}`} />
              </td>
              <td data-l="Status">
                <span className="flex flex-wrap gap-1.5">
                  <StatusPill status={m.verificationStatus} />
                  {m.isAltFlagged && <StatusPill status="FLAGGED" />}
                </span>
              </td>
              <td data-l="Joined" className="whitespace-nowrap text-mute">
                {m.hasLeft && m.leftAt ? `Left ${ago(m.leftAt)}` : ago(m.createdAt)}
              </td>
              <td data-l="Level" className="text-right">
                {m.level}
              </td>
              <td data-l="XP" className="text-right">
                {compact(m.totalXp)}
              </td>
              <td data-l="Messages" className="text-right">
                {compact(m.messageCount)}
              </td>
              <td data-l="Invites" className="text-right">
                {whole(m.totalInvites + m.bonusInvites)}
                {m.fakeInvites > 0 && <span className="block text-[0.875rem] text-dim">{m.fakeInvites} fake</span>}
              </td>
              <td data-l="Approved clips" className="text-right">
                {whole(m.approvedSubmissions)} of {whole(m.totalSubmissions)}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No members match">Try another name, or a different filter.</Empty>
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/members", { ...query, page: p })} />
    </>
  );
}
