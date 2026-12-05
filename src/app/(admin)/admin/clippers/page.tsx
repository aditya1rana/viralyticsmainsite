import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminClippers } from "@/lib/server/admin";
import { PageTitle, Pager } from "@/components/app/Shell";
import { qs } from "@/components/admin/Filters";
import { Avatar } from "@/components/earn/bits";
import { compact, shortDate, whole } from "@/lib/format";

export const metadata = { title: "Clippers" };

export default async function Clippers({ searchParams }: PageProps<"/admin/clippers">) {
  await requireAdmin();
  const sp = (await searchParams) as { q?: string; page?: string };
  const data = await adminClippers({ q: sp.q, page: Number(sp.page) || 1 });
  return (
    <>
      <PageTitle title="Clippers" sub={`${whole(data.total)} members of the Viralytics Discord, ranked by approved views.`} />
      <form className="mb-4 flex gap-2" action="/admin/clippers">
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search name, username or Discord id" className="field !h-10 max-w-sm" />
        <button type="submit" className="h-10 rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40">
          Search
        </button>
      </form>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>Clipper</th>
              <th>Joined</th>
              <th className="text-right">Verified accounts</th>
              <th className="text-right">Clips</th>
              <th className="text-right">Approved</th>
              <th className="text-right">Approved views</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/admin/clippers/${r.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                    <Avatar src={r.avatarUrl} name={r.globalName || r.username} size={28} />
                    <span>
                      <span className="block">{r.globalName || r.username}</span>
                      <span className="label block text-dim">@{r.username}</span>
                    </span>
                  </Link>
                </td>
                <td className="label text-mute">{shortDate(r.joined)}</td>
                <td className="text-right tabular-nums">{r.accounts}</td>
                <td className="text-right tabular-nums">{whole(r.clips)}</td>
                <td className="text-right tabular-nums">{whole(r.approved)}</td>
                <td className="text-right tabular-nums text-bone">{compact(r.views)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.rows.length === 0 && <p className="px-5 py-12 text-center text-mute">No clippers match that search.</p>}
      </div>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/clippers", { q: sp.q, page: p })} />
    </>
  );
}
