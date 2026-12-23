import { requireAdmin } from "@/lib/server/auth";
import { recentVisits, visitOverview, VISIT_FILTERS } from "@/lib/server/visits";
import { visitorsPerDay } from "@/lib/server/analytics";
import { missingTable } from "@/lib/server/logins";
import { Empty, Group, PageTitle, Pager, Panel, Stat, Stats, Table } from "@/components/app/Shell";
import { Who } from "@/components/app/Rows";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { Tabs, qs } from "@/components/admin/Filters";
import { Pill } from "@/components/earn/bits";
import { ago, count, duration, plural, whole } from "@/lib/format";
import { countryName } from "@/lib/countries";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Visitors" };

const bars = (rows: { label: string; n: number }[], label: (s: string) => string = (s) => s, take = 8) =>
  rows.slice(0, take).map((r) => ({ key: r.label, label: label(r.label), value: r.n }));

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "0%");

/** "Mumbai, MH, India": the parts that are known. */
const placeLine = (city: string | null, region: string | null, country: string | null) =>
  [city, region, country ? countryName(country) : null].filter(Boolean).join(", ") || "Unknown";

const VIEWS = [
  ["ALL", "Everything"],
  ["found", "How they found us"],
  ["pages", "What they did"],
  ["people", "Who they are"],
  ["crawlers", "Search and AI crawlers"],
  ["visits", "Every visit"],
] as const;

const GRID = "grid grid-cols-1 gap-x-14 gap-y-14 lg:grid-cols-2";

export default async function Visitors({ searchParams }: PageProps<"/admin/visitors">) {
  await requireAdmin();
  const sp = (await searchParams) as { page?: string; filter?: string; view?: string };
  const view = VIEWS.find(([k]) => k === sp.view)?.[0] ?? "ALL";
  // The page opens with everything on it; a tab leaves only its own part.
  const all = view === "ALL";
  const part = all ? "mt-20" : "";
  const [o, perDay] = await Promise.all([
    visitOverview(),
    visitorsPerDay(30).catch((e) => {
      if (missingTable(e)) return null;
      throw e;
    }),
  ]);

  return (
    <>
      <PageTitle title="Visitors" sub="Everyone who opens the site, signed in or not. Visitors are counted once a day; a cookie with a random code recognises a browser that comes back on another day." />

      {!o || !perDay ? (
        <Panel title="Visitor stats aren't switched on yet">
          <p className="max-w-[62ch] text-[0.9375rem] leading-relaxed text-mute">
            The database doesn&apos;t have the visits table yet. Once it does, every page view from then on shows up here.
          </p>
        </Panel>
      ) : (
        <>
          <Stats className="grid-cols-2 lg:grid-cols-5">
            <Stat label="On the site now" value={whole(o.live)} hint="last 5 minutes" />
            <Stat label="Visitors today" value={whole(o.today)} hint="since midnight UTC" />
            <Stat label="Visitors, 7 days" value={whole(o.week)} hint="counted once a day" />
            <Stat label="Visitors, 30 days" value={whole(o.month)} hint={count(o.visits, "visit", "visits")} />
            <Stat label="Page views, 30 days" value={whole(o.views)} hint={o.visits ? `${(o.views / o.visits).toFixed(1)} pages a visit` : "no visits yet"} />
            <Stat label="Signed in, 30 days" value={whole(o.people)} hint={plural(o.people, "person", "people")} />
            <Stat label="Typical visit" value={o.tracked ? duration(o.medianSeconds) : "None yet"} hint="median time on the site" />
            <Stat label="Left after one page" value={pct(o.bounced, o.tracked)} hint={`of ${count(o.tracked, "timed visit", "timed visits")}`} />
            <Stat label="Members who came back" value={whole(o.returningMembers)} hint="signed in on 2 or more days" />
            <Stat label="Returning browsers" value={whole(o.returningBrowsers)} hint="seen on 2 or more days" />
          </Stats>

          <Panel title="Visitors per day" className="mt-14">
            <DailyColumns data={perDay} unit={["visitor", "visitors"]} />
          </Panel>

          <div className="mb-12 mt-14">
            <Tabs base="/admin/visitors" param="view" value={view} options={VIEWS} query={{}} label="What to show" />
          </div>

          {(all || view === "found") && (
            <Group title="How they found the site" className="">
            <div className={GRID}>
              <Panel title="Where they came from">
                <Bars rows={bars(o.sources)} format={whole} empty="No visits yet." />
              </Panel>
              <Panel title="Referring pages">
                <Bars rows={bars(o.referrers)} format={whole} empty="No other site has linked a visitor here yet." />
              </Panel>
              <Panel title="Campaign links">
                <Bars
                  rows={o.campaigns.map((c) => ({
                    key: `${c.source}|${c.medium}|${c.campaign}`,
                    label: c.campaign,
                    detail: [c.source, c.medium].filter(Boolean).join(", "),
                    value: c.n,
                  }))}
                  format={whole}
                  empty="No visits from links tagged with utm_campaign yet."
                />
              </Panel>
              <Panel title="Which site">
                <Bars rows={bars(o.hosts)} format={whole} empty="No page views yet." />
              </Panel>
            </div>
            </Group>
          )}

          {(all || view === "pages") && (
            <Group title="What they did" className={part}>
            <div className={GRID}>
              <Panel title="Top pages" hint="Views, with the average time on the page and how far down it people scrolled." className="lg:col-span-2">
                <Bars
                  rows={o.pages.map((p) => ({
                    key: p.label,
                    label: p.label,
                    detail: p.seconds === null ? undefined : `${duration(p.seconds)}${p.scroll === null ? "" : `, ${Math.round(p.scroll)}% read`}`,
                    value: p.n,
                  }))}
                  format={whole}
                  empty="No page views yet."
                />
              </Panel>
              <Panel title="Where they left">
                <Bars rows={bars(o.exits)} format={whole} empty="No finished visits yet." />
              </Panel>
              <Panel title="Links clicked out of the site">
                <Bars rows={bars(o.clicks, (s) => s, 10)} format={whole} empty="Nobody has clicked a link out yet." />
              </Panel>
            </div>
            </Group>
          )}

          {(all || view === "people") && (
            <Group title="Who they are" sub="Where they are, what they browse on and who runs their connection." className={part}>
            <div className={GRID}>
              <Panel title="Companies and internet providers" hint="Who runs the connection a visit came from. An office network shows the company's name; at home or on mobile it shows the internet provider." className="lg:col-span-2">
                <Bars rows={bars(o.networks, (s) => s, 10)} format={whole} empty="No networks looked up yet." />
              </Panel>
              <Panel title="Countries">
                <Bars rows={bars(o.countries, countryName)} format={whole} empty="No visits yet." />
              </Panel>
              <Panel title="Cities">
                <Bars rows={o.cities.map((c) => ({ key: `${c.city}|${c.region}|${c.country}`, label: placeLine(c.city, c.region, c.country), value: c.n }))} format={whole} empty="No cities yet." />
              </Panel>
              <Panel title="Languages">
                <Bars rows={bars(o.languages)} format={whole} empty="No visits yet." />
              </Panel>
              <Panel title="Devices">
                <Bars rows={bars(o.devices)} format={whole} empty="No visits yet." />
              </Panel>
              <Panel title="Browsers">
                <Bars rows={bars(o.browsers)} format={whole} empty="No visits yet." />
              </Panel>
              <Panel title="Screen sizes">
                <Bars rows={bars(o.screens)} format={whole} empty="No visits yet." />
              </Panel>
            </div>
            </Group>
          )}

          {(all || view === "crawlers") && (
            <Group
              title="Search engines and AI crawlers, 30 days"
              sub={
                <>
                  Google and Bing crawl pages to list them in search; ChatGPT search uses Bing&apos;s index too. &quot;Reading for a user&quot; means an AI assistant opened the page while
                  answering someone&apos;s question.
                </>
              }
              className={part}
            >
              {o.bots.length ? (
                <Table head={["Crawler", ">Pages fetched", ">Last visit"]}>
                  {o.bots.map((b) => (
                    <tr key={b.name}>
                      <td className="text-bone">{b.name}</td>
                      <td data-l="Pages fetched" className="text-right">
                        {whole(b.n)}
                      </td>
                      <td data-l="Last visit" className="text-right text-mute">
                        {ago(b.last)}
                      </td>
                    </tr>
                  ))}
                </Table>
              ) : (
                <p className="text-mute">No crawlers have visited since visitor stats started.</p>
              )}
            </Group>
          )}

          {(all || view === "visits") && <Visits page={Number(sp.page) || 1} filter={sp.filter} view={all ? undefined : view} className={part} />}
        </>
      )}
    </>
  );
}

async function Visits({ page, filter, view, className }: { page: number; filter?: string; view?: string; className?: string }) {
  const data = await recentVisits({ page, filter });
  const query = { view, filter: data.filter === "all" ? undefined : data.filter };
  return (
    <Group title="Recent visits" sub={`${count(data.total, "visit", "visits")}. A visit starts when someone opens the site and lists the pages they went on to. Time counts only while the page is on screen.`} id="visits" className={className}>
      <div className="mb-2">
        <Tabs
          base="/admin/visitors"
          param="filter"
          value={data.filter === "all" ? "ALL" : data.filter}
          options={Object.entries(VISIT_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)}
          query={query}
          label="Which visits"
        />
      </div>
      {data.rows.length ? (
        <Table head={["Visitor", "Came from", "Pages", "Time", "Where", ">When"]}>
          {data.rows.map((r) => {
            const exit = r.pages.length > 1 ? r.pages[r.pages.length - 1] : null;
            const from = r.referrerUrl ?? r.referrer;
            return (
              <tr key={r.id} className="[&>td]:align-top">
                <td>
                  {r.user ? <Who href={`/admin/users/${r.user.id}`} src={r.user.avatarUrl} name={r.user.globalName || r.user.username} size={28} /> : <span className="text-mute">Not signed in</span>}
                  {r.returning && (
                    <span className="mt-1.5 block">
                      <Pill>Returning</Pill>
                    </span>
                  )}
                </td>
                <td data-l="Came from" className="max-w-[15rem]">
                  <span className="text-bone">{r.source ?? "Direct"}</span>
                  {from && from.toLowerCase() !== r.source?.toLowerCase() && (
                    <span className="mt-0.5 block truncate text-[0.875rem] text-dim" title={from}>
                      {from}
                    </span>
                  )}
                  {r.utmCampaign && (
                    <span className="mt-0.5 block text-[0.875rem] text-mute">
                      Campaign {r.utmCampaign}
                      {r.utmMedium ? ` (${r.utmMedium})` : ""}
                    </span>
                  )}
                </td>
                <td data-l="Pages" className="max-w-[18rem] [overflow-wrap:anywhere]">
                  <span className="text-bone">{r.path}</span>
                  {r.pages.length > 1 && (
                    <span className="block text-[0.875rem] text-dim" title={r.pages.join("  →  ")}>
                      then {r.pages.slice(1, 4).join(", ")}
                      {r.pages.length > 4 ? ` and ${r.pages.length - 4} more` : ""}
                    </span>
                  )}
                  {exit && exit !== r.path && <span className="block text-[0.875rem] text-dim">Left from {exit}</span>}
                  {r.clicks.length > 0 && <span className="mt-0.5 block text-[0.875rem] text-mute">Clicked {r.clicks.join(", ")}</span>}
                </td>
                <td data-l="Time" className="whitespace-nowrap">
                  <span className="text-bone">{r.visitSeconds === null ? "Not reported" : duration(r.visitSeconds)}</span>
                  <span className="block text-[0.875rem] text-dim">{count(r.pages.length, "page", "pages")}</span>
                  {r.entryScroll !== null && (
                    <span className="block text-[0.875rem] text-dim" title="How far down the first page they scrolled">
                      Scrolled {r.entryScroll}%
                    </span>
                  )}
                </td>
                <td data-l="Where" className="max-w-[17rem] text-mute">
                  {placeLine(r.city, r.region, r.country)}
                  {r.network && <span className="block text-[0.875rem] text-mute">{r.network}</span>}
                  <span className="block text-[0.875rem] text-dim">{[r.device, r.browser, r.os, r.screen].filter(Boolean).join(", ")}</span>
                  {(r.language || r.timezone) && <span className="block text-[0.875rem] text-dim">{[r.language, r.timezone].filter(Boolean).join(", ")}</span>}
                </td>
                <td data-l="When" className="whitespace-nowrap text-right" title={r.createdAt.toISOString()}>
                  {ago(r.createdAt)}
                  <span className="block text-[0.875rem] text-dim">{r.host}</span>
                </td>
              </tr>
            );
          })}
        </Table>
      ) : (
        <Empty title="No visits match" />
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => `${qs("/admin/visitors", { ...query, page: p })}#visits`} />
    </Group>
  );
}
