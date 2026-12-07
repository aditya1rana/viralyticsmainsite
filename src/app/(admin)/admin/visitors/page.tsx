import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { recentVisits, visitOverview, VISIT_FILTERS } from "@/lib/server/visits";
import { visitorsPerDay } from "@/lib/server/analytics";
import { missingTable } from "@/lib/server/logins";
import { PageTitle, Pager, Panel, Stat } from "@/components/app/Shell";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { Tabs, qs } from "@/components/admin/Filters";
import { Avatar, Pill } from "@/components/earn/bits";
import { ago, count, plural, whole } from "@/lib/format";
import { countryName } from "@/lib/countries";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Visitors" };

const bars = (rows: { label: string; n: number }[], label: (s: string) => string = (s) => s, take = 8) =>
  rows.slice(0, take).map((r) => ({ key: r.label, label: label(r.label), value: r.n }));

export default async function Visitors({ searchParams }: PageProps<"/admin/visitors">) {
  await requireAdmin();
  const sp = (await searchParams) as { page?: string; filter?: string };
  const [o, perDay] = await Promise.all([
    visitOverview(),
    visitorsPerDay(30).catch((e) => {
      if (missingTable(e)) return null;
      throw e;
    }),
  ]);

  return (
    <>
      <PageTitle
        title="Visitors"
        sub="Everyone who opens the site, signed in or not. No cookies are used: each visitor is counted once a day from an anonymous fingerprint, so someone who comes back on another day counts again."
      />

      {!o || !perDay ? (
        <Panel title="Visitor stats aren't switched on yet">
          <p className="max-w-[62ch] text-[0.9375rem] leading-relaxed text-mute">
            The database doesn&apos;t have the visits table yet. Once it does, every page view from then on shows up here.
          </p>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            <Stat label="On the site now" value={whole(o.live)} hint="last 5 minutes" />
            <Stat label="Visitors today" value={whole(o.today)} hint="since midnight UTC" />
            <Stat label="Visitors, 7 days" value={whole(o.week)} hint="counted once a day" />
            <Stat label="Visitors, 30 days" value={whole(o.month)} hint={count(o.visits, "visit", "visits")} />
            <Stat label="Page views, 30 days" value={whole(o.views)} hint={o.visits ? `${(o.views / o.visits).toFixed(1)} pages a visit` : "no visits yet"} />
            <Stat label="Signed in, 30 days" value={whole(o.people)} hint={plural(o.people, "person", "people")} />
          </div>

          <Panel title="Visitors per day" className="mt-4">
            <DailyColumns data={perDay} unit={["visitor", "visitors"]} />
          </Panel>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Where they came from">
              <Bars rows={bars(o.sources)} format={whole} empty="No visits yet." />
            </Panel>
            <Panel title="Top pages">
              <Bars rows={bars(o.pages, (p) => p, 10)} format={whole} empty="No page views yet." />
            </Panel>
            <Panel title="Countries">
              <Bars rows={bars(o.countries, countryName)} format={whole} empty="No visits yet." />
            </Panel>
            <Panel title="Devices">
              <Bars rows={bars(o.devices)} format={whole} empty="No visits yet." />
            </Panel>
            <Panel title="Browsers">
              <Bars rows={bars(o.browsers)} format={whole} empty="No visits yet." />
            </Panel>
            <Panel title="Which site">
              <Bars rows={bars(o.hosts)} format={whole} empty="No page views yet." />
            </Panel>
          </div>

          <Panel title="Search engines and AI crawlers, 30 days" className="mt-4" pad={false}>
            {o.bots.length ? (
              <div className="overflow-x-auto">
                <table className="dtable">
                  <thead>
                    <tr>
                      <th>Crawler</th>
                      <th className="text-right">Pages fetched</th>
                      <th>Last visit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.bots.map((b) => (
                      <tr key={b.name}>
                        <td className="text-bone">{b.name}</td>
                        <td className="text-right tabular-nums">{whole(b.n)}</td>
                        <td className="text-mute">{ago(b.last)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-10 text-center text-mute">No crawlers have visited since visitor stats started.</p>
            )}
            <p className="border-t border-line px-5 py-4 text-[0.85rem] leading-relaxed text-dim">
              Google and Bing crawl pages to list them in search; ChatGPT search uses Bing&apos;s index too. &quot;Reading for a user&quot; means an AI
              assistant opened the page while answering someone&apos;s question.
            </p>
          </Panel>

          <Visits page={Number(sp.page) || 1} filter={sp.filter} />
        </>
      )}
    </>
  );
}

async function Visits({ page, filter }: { page: number; filter?: string }) {
  const data = await recentVisits({ page, filter });
  const query = { filter: data.filter === "all" ? undefined : data.filter };
  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="display text-[1.6rem] text-bone">Recent visits</h2>
        <Tabs
          base="/admin/visitors"
          param="filter"
          value={data.filter === "all" ? "ALL" : data.filter}
          options={Object.entries(VISIT_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)}
          query={query}
        />
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>When</th>
              <th>Visitor</th>
              <th>Came from</th>
              <th>Pages</th>
              <th>Where</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap" title={r.createdAt.toISOString()}>
                  {ago(r.createdAt)}
                  <span className="block text-[0.8rem] text-dim">{r.host}</span>
                </td>
                <td>
                  {r.user ? (
                    <Link href={`/admin/users/${r.user.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                      <Avatar src={r.user.avatarUrl} name={r.user.globalName || r.user.username} size={28} />
                      <span className="truncate">{r.user.globalName || r.user.username}</span>
                    </Link>
                  ) : (
                    <span className="text-mute">Not signed in</span>
                  )}
                </td>
                <td className="whitespace-nowrap">
                  <Pill tone={r.source === "Direct" ? "quiet" : "live"}>{r.source ?? "Direct"}</Pill>
                  {r.referrer && r.referrer.toLowerCase() !== r.source?.toLowerCase() && <span className="mt-1 block text-[0.8rem] text-dim">{r.referrer}</span>}
                </td>
                <td className="min-w-[14rem]">
                  <span className="text-bone">{r.path}</span>
                  {r.pages.length > 1 && (
                    <span className="block text-[0.8rem] text-dim" title={r.pages.join("  →  ")}>
                      then {r.pages.slice(1, 4).join(", ")}
                      {r.pages.length > 4 ? ` and ${r.pages.length - 4} more` : ""}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap text-mute">
                  {countryName(r.country)}
                  <span className="block text-[0.8rem] text-dim">{[r.device, r.browser].filter(Boolean).join(", ")}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.rows.length && <p className="px-5 py-12 text-center text-mute">No visits match.</p>}
      </div>
      <p className="mt-3 text-[0.8rem] text-dim">{count(data.total, "visit", "visits")}. A visit starts when someone opens the site and lists the pages they went on to.</p>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/visitors", { ...query, page: p })} />
    </section>
  );
}
