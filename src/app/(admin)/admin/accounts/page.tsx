import { requireAdmin } from "@/lib/server/auth";
import { adminAccounts } from "@/lib/server/admin";
import { disconnectAccountAdminAction } from "@/app/actions/admin";
import { Empty, PageTitle, Pager, Panel, Stat, Stats, Table } from "@/components/app/Shell";
import { Handle, Who } from "@/components/app/Rows";
import { Bars } from "@/components/charts/Charts";
import { NewMark, SeenNow } from "@/components/app/NewSince";
import { accountTotals } from "@/lib/server/adminNew";
import { ActionButton } from "@/components/admin/ActionButton";
import { FilterRow, Tabs, qs, searchButton, searchForm } from "@/components/admin/Filters";
import { StatusPill } from "@/components/earn/bits";
import { CONNECTABLE, audienceLabel, nicheLabel, platformInfo, type PlatformKey } from "@/lib/platforms";
import { ago, compact, count, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Accounts" };

const STATUSES = [["ALL", "All"], ["VERIFIED", "Verified"], ["PENDING", "Waiting for code"], ["DISCONNECTED", "Disconnected"]] as const;

export default async function Accounts({ searchParams }: PageProps<"/admin/accounts">) {
  await requireAdmin();
  const sp = (await searchParams) as Record<string, string | undefined>;
  const status = STATUSES.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [data, t] = await Promise.all([adminAccounts({ status, platform: sp.platform, q: sp.q, page: Number(sp.page) || 1 }), accountTotals()]);
  return (
    <>
      <SeenNow seenKey="admin-accounts" />
      <PageTitle title="Connected accounts" sub={`Social accounts clippers connected with a bio code, here or in Discord. ${whole(data.total)} shown.`} />
      <Stats className="grid-cols-2 lg:grid-cols-4">
        <Stat label="Pages connected" value={whole(t.pages)} hint="Verified with a bio code" />
        <Stat label="Clippers with pages" value={whole(t.clippers)} hint={t.clippers ? `${(t.pages / t.clippers).toFixed(1)} pages each on average` : undefined} />
        <Stat label="Total followers" value={compact(t.followers)} hint={`${whole(t.followers)} across every verified page`} />
        <Stat label="Waiting for code" value={whole(t.waiting)} hint="Started connecting, not verified yet" />
      </Stats>
      {t.platforms.length > 0 && (
        <Panel title="Followers by platform" className="mt-14">
          <Bars
            rows={t.platforms.map((p) => ({
              key: p.platform,
              label: platformInfo[p.platform as PlatformKey]?.short ?? p.platform,
              value: p.followers,
              detail: `on ${count(p.pages, "page", "pages")}`,
              href: qs("/admin/accounts", { status: "VERIFIED", platform: p.platform }),
            }))}
          />
        </Panel>
      )}
      <div className="mt-14">
        <FilterRow>
          <Tabs base="/admin/accounts" param="status" value={status} options={STATUSES} query={sp} label="Filter accounts" />
          <form className={searchForm} action="/admin/accounts">
            {status !== "ALL" && <input type="hidden" name="status" value={status} />}
            <select name="platform" defaultValue={sp.platform ?? ""} className="field !w-auto" aria-label="Platform">
              <option value="">All platforms</option>
              {CONNECTABLE.map((p) => (
                <option key={p} value={p}>
                  {platformInfo[p].short}
                </option>
              ))}
            </select>
            <input name="q" defaultValue={sp.q ?? ""} placeholder="Search handle or clipper" aria-label="Handle or clipper" className="field" />
            <button type="submit" className={searchButton}>
              Search
            </button>
          </form>
        </FilterRow>
      </div>
      {data.rows.length ? (
        <Table head={["Account", "Clipper", "Status", ">Followers", "Niche and audience", "Checked", ">Change"]} wide>
          {data.rows.map((a) => (
            <tr key={a.id}>
              <td>
                <Handle href={a.profileUrl} platform={a.platform as PlatformKey} handle={a.handle}>
                  <NewMark seenKey="admin-accounts" at={a.createdAt} />
                </Handle>
                {a.displayName && <span className="block text-[0.875rem] text-dim">{a.displayName}</span>}
              </td>
              <td data-l="Clipper">
                <Who href={`/admin/users/${a.user.id}`} src={a.user.avatarUrl} name={a.user.globalName || a.user.username} size={24} />
              </td>
              <td data-l="Status">
                <StatusPill status={a.status} />
                {a.status === "PENDING" && <span className="mono mt-1 block select-all text-[0.875rem] text-dim">{a.verificationCode}</span>}
              </td>
              <td data-l="Followers" className="text-right">
                {a.followers != null ? compact(a.followers) : <span className="text-dim">Unknown</span>}
              </td>
              <td data-l="Niche and audience" className="text-mute">
                {nicheLabel(a.niche)}
                <span className="block text-[0.875rem] text-dim">{audienceLabel(a.audience)}</span>
              </td>
              <td data-l="Checked" className="whitespace-nowrap text-mute">
                {a.lastCheckedAt ? ago(a.lastCheckedAt) : "Never"}
              </td>
              <td className="text-right">
                {a.status !== "DISCONNECTED" && (
                  <ActionButton action={disconnectAccountAdminAction} fields={{ id: a.id }} variant="danger" confirm={`Disconnect @${a.handle}? The clipper can connect it again with a new code.`}>
                    Disconnect
                  </ActionButton>
                )}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No accounts match">Try another handle, or a different filter.</Empty>
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/accounts", { ...sp, page: p })} />
    </>
  );
}
