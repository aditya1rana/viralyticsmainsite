import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { botMembers, MEMBER_SORTS } from "@/lib/server/bot";
import { PageTitle, Pager } from "@/components/app/Shell";
import { Tabs, qs } from "@/components/admin/Filters";
import { Avatar, StatusPill } from "@/components/earn/bits";
import { ago, compact, whole } from "@/lib/format";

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
      <PageTitle title="Members" sub={`${whole(data.total)} match. Everyone the bot tracks in the Discord server: verification, XP, invites and clips.`} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs base="/admin/members" param="status" value={status} options={STATUSES} query={query} />
        <form className="flex flex-wrap gap-2" action="/admin/members">
          {query.status && <input type="hidden" name="status" value={query.status} />}
          <select name="sort" defaultValue={sort} className="field !h-10 !w-auto" aria-label="Sort by">
            {Object.entries(SORT_LABEL).map(([k, v]) => (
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
              <th>Member</th>
              <th>Status</th>
              <th>Joined</th>
              <th className="text-right">Level</th>
              <th className="text-right">XP</th>
              <th className="text-right">Messages</th>
              <th className="text-right">Invites</th>
              <th className="text-right">Clips</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((m) => (
              <tr key={m.id}>
                <td>
                  <Link href={`/admin/members/${m.userId}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                    <Avatar src={m.user.avatarUrl} name={m.user.globalName || m.user.username} size={26} />
                    <span className="min-w-0">
                      <span className="block truncate">{m.user.globalName || m.user.username}</span>
                      <span className="label block text-dim">@{m.user.username}</span>
                    </span>
                  </Link>
                </td>
                <td>
                  <span className="flex flex-wrap gap-1.5">
                    <StatusPill status={m.verificationStatus} />
                    {m.isAltFlagged && <StatusPill status="FLAGGED" />}
                  </span>
                </td>
                <td className="whitespace-nowrap text-mute">{m.hasLeft && m.leftAt ? `left ${ago(m.leftAt)}` : ago(m.createdAt)}</td>
                <td className="text-right tabular-nums">{m.level}</td>
                <td className="text-right tabular-nums">{compact(m.totalXp)}</td>
                <td className="text-right tabular-nums">{compact(m.messageCount)}</td>
                <td className="text-right tabular-nums">
                  {whole(m.totalInvites + m.bonusInvites)}
                  {m.fakeInvites > 0 && <span className="label ml-1 text-dim">({m.fakeInvites} fake)</span>}
                </td>
                <td className="text-right tabular-nums">
                  {whole(m.approvedSubmissions)} <span className="text-dim">/ {whole(m.totalSubmissions)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.rows.length && <p className="px-5 py-10 text-center text-mute">No members match.</p>}
      </div>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/members", { ...query, page: p })} />
    </>
  );
}
