import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminAccounts } from "@/lib/server/admin";
import { disconnectAccountAdminAction } from "@/app/actions/admin";
import { PageTitle, Pager } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { Tabs, qs } from "@/components/admin/Filters";
import { Avatar, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { CONNECTABLE, audienceLabel, nicheLabel, platformInfo, type PlatformKey } from "@/lib/platforms";
import { ago, compact, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Accounts" };

const STATUSES = [["ALL", "All"], ["VERIFIED", "Verified"], ["PENDING", "Waiting for code"], ["DISCONNECTED", "Disconnected"]] as const;

export default async function Accounts({ searchParams }: PageProps<"/admin/accounts">) {
  await requireAdmin();
  const sp = (await searchParams) as Record<string, string | undefined>;
  const status = STATUSES.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const data = await adminAccounts({ status, platform: sp.platform, q: sp.q, page: Number(sp.page) || 1 });
  return (
    <>
      <PageTitle title="Accounts" sub={`Social accounts clippers connected with a bio code, here or in Discord. ${whole(data.total)} shown.`} />
      <div className="mb-4 flex flex-col gap-3">
        <Tabs base="/admin/accounts" param="status" value={status} options={STATUSES} query={sp} />
        <form className="flex flex-wrap gap-2" action="/admin/accounts">
          {status !== "ALL" && <input type="hidden" name="status" value={status} />}
          <select name="platform" defaultValue={sp.platform ?? ""} className="field !h-10 !w-auto">
            <option value="">All platforms</option>
            {CONNECTABLE.map((p) => (
              <option key={p} value={p}>
                {platformInfo[p].short}
              </option>
            ))}
          </select>
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search handle or clipper" className="field !h-10 !w-64" />
          <button type="submit" className="h-10 rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40">
            Filter
          </button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>Account</th>
              <th>Clipper</th>
              <th>Status</th>
              <th className="text-right">Followers</th>
              <th>Niche and audience</th>
              <th>Checked</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.rows.map((a) => (
              <tr key={a.id}>
                <td>
                  <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-bone hover:text-signal">
                    <PlatformGlyph platform={a.platform as PlatformKey} /> @{a.handle}
                  </a>
                  {a.displayName && <span className="label block text-dim">{a.displayName}</span>}
                </td>
                <td>
                  <Link href={`/admin/users/${a.user.id}`} className="flex items-center gap-2 text-mute hover:text-bone">
                    <Avatar src={a.user.avatarUrl} name={a.user.globalName || a.user.username} size={24} />
                    {a.user.globalName || a.user.username}
                  </Link>
                </td>
                <td>
                  <StatusPill status={a.status} />
                  {a.status === "PENDING" && <span className="mono mt-1 block text-[0.75rem] text-dim">{a.verificationCode}</span>}
                </td>
                <td className="text-right tabular-nums">{a.followers != null ? compact(a.followers) : "–"}</td>
                <td className="label text-mute">
                  {nicheLabel(a.niche)}
                  <br />
                  {audienceLabel(a.audience)}
                </td>
                <td className="label text-dim">{a.lastCheckedAt ? ago(a.lastCheckedAt) : "Never"}</td>
                <td className="text-right">
                  {a.status !== "DISCONNECTED" && (
                    <ActionButton action={disconnectAccountAdminAction} fields={{ id: a.id }} variant="danger" confirm={`Disconnect @${a.handle}? The clipper can connect it again with a new code.`}>
                      Disconnect
                    </ActionButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.rows.length === 0 && <p className="px-5 py-12 text-center text-mute">No accounts match these filters.</p>}
      </div>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/accounts", { ...sp, page: p })} />
    </>
  );
}
