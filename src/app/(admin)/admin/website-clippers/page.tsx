import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { CLIPPER_FILTERS, CLIPPER_SORTS, websiteClippers, websiteOverview, type WebsiteClipper } from "@/lib/server/websiteClippers";
import { Empty, PageTitle, Pager, Panel, Stat, Stats } from "@/components/app/Shell";
import { Handle } from "@/components/app/Rows";
import { FilterRow, Tabs, qs, searchButton, searchForm } from "@/components/admin/Filters";
import { Avatar, Pill, StatusPill } from "@/components/earn/bits";
import { ago, compact, count, money, shortDate, whole } from "@/lib/format";
import { countryName } from "@/lib/countries";
import { accountLabel, isGoogleId } from "@/lib/identity";
import { NewMark, SeenNow } from "@/components/app/NewSince";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Website clippers" };

const device = (r: { browser: string | null; os: string | null; device: string | null }) =>
  [r.browser, r.os && `on ${r.os}`].filter(Boolean).join(" ") || r.device || "Unknown browser";

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.9rem] text-dim">{label}</dt>
      <dd className="mt-0.5 text-[1.0625rem] font-medium tabular-nums text-bone">{value}</dd>
    </div>
  );
}

/** One clipper: who they are, how they use the site, their accounts, campaigns, clips and money. */
const FULL = "h-11 shrink-0 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone transition-colors hover:border-bone/40";

function Clipper({ c }: { c: WebsiteClipper }) {
  const name = c.globalName || c.username;
  return (
    <li className="border-b border-line py-7 last:border-b-0">
      <div className="flex items-start gap-4">
        <Avatar src={c.avatarUrl} name={name} size={48} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Link href={`/admin/users/${c.id}`} className="hit truncate text-[1.125rem] font-medium text-bone transition-colors hover:text-signal">
              {name}
            </Link>
            <NewMark seenKey="admin-clippers" at={c.first} />
            {isGoogleId(c.id) ? <Pill>Google sign-in</Pill> : c.joined == null ? <Pill>Not in the server</Pill> : c.hasLeft ? <Pill tone="bad">Left the server</Pill> : <Pill tone="live">In the server</Pill>}
            {c.signedIn && (
              <Pill tone="live" dot>
                Signed in now
              </Pill>
            )}
          </p>
          <p className="mt-0.5 truncate text-[0.9rem] text-dim">
            @{c.username}, {accountLabel(c.id)}
          </p>
          <p className="mt-1.5 text-[0.9375rem] text-mute">
            On the site since {shortDate(c.first)}, last signed in {ago(c.last)}, {count(c.logins, "sign-in", "sign-ins")}. {device(c)}
            {c.country ? `, ${countryName(c.country)}` : ""}.
          </p>
          <Link href={`/admin/users/${c.id}`} className={`${FULL} mt-3 inline-flex sm:hidden`}>
            Full record
          </Link>
        </div>
        <Link href={`/admin/users/${c.id}`} className={`${FULL} hidden sm:inline-flex`}>
          Full record
        </Link>
      </div>

      <div className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2 sm:pl-16 xl:grid-cols-[1.2fr_1fr_1.1fr]">
        <div className="min-w-0">
          <h3 className="mb-1.5 text-[0.9rem] text-dim">Accounts{c.verified > 0 && `, ${compact(c.followers)} followers`}</h3>
          {c.accounts.length ? (
            <ul className="space-y-1.5">
              {c.accounts.map((a) => (
                <li key={a.id} className="flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.9375rem]">
                  <Handle href={a.profileUrl} platform={a.platform} handle={a.handle} />
                  {a.followers != null && <span className="text-dim">{compact(a.followers)}</span>}
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9375rem] text-mute">No account connected yet.</p>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="mb-1.5 text-[0.9rem] text-dim">Campaigns</h3>
          {c.campaigns.length ? (
            <ul className="space-y-1.5">
              {c.campaigns.map((x) => (
                <li key={x.id} className="flex min-h-8 items-center justify-between gap-3 text-[0.9375rem] sm:justify-start">
                  <Link href={`/admin/campaigns/${x.id}`} className="hit min-w-0 break-words leading-snug text-bone transition-colors hover:text-signal">
                    {x.name}
                  </Link>
                  <StatusPill status={x.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9375rem] text-mute">Hasn&apos;t joined one.</p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 min-[480px]:grid-cols-4 sm:col-span-2 xl:col-span-1 xl:grid-cols-2">
          <Figure label="Approved clips" value={`${whole(c.approved)} of ${whole(c.clips)}`} />
          <Figure label="Approved views" value={compact(c.views)} />
          <Figure label="Earned" value={money(c.earned, "USD", { cents: true })} />
          <Figure label="Paid out" value={money(c.paid, "USD", { cents: true })} />
        </dl>
      </div>
    </li>
  );
}

export default async function WebsiteClippers({ searchParams }: PageProps<"/admin/website-clippers">) {
  await requireAdmin();
  const sp = (await searchParams) as { q?: string; page?: string; filter?: string; sort?: string };
  const [o, data] = await Promise.all([websiteOverview(), websiteClippers({ q: sp.q, page: Number(sp.page) || 1, filter: sp.filter, sort: sp.sort })]);

  if (!o || !data) {
    return (
      <>
        <PageTitle title="Website clippers" sub="Everyone who has signed in to the site." />
        <Panel title="Sign-in history isn't switched on yet">
          <p className="max-w-[62ch] text-[0.9375rem] leading-relaxed text-mute">The database doesn&apos;t have the sign-in table yet, so there&apos;s no one to list.</p>
        </Panel>
      </>
    );
  }

  const query = { q: sp.q, filter: data.filter === "all" ? undefined : data.filter, sort: data.sort === "newest" ? undefined : data.sort };
  return (
    <>
      <SeenNow seenKey="admin-clippers" />
      <PageTitle title="Website clippers" sub="Everyone who has signed in to the site with Discord or Google: when and from what, every account they've connected, the campaigns they're in, and their clips and earnings." />
      <Stats className="grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Clippers on the site" value={whole(o.people)} hint={`${whole(o.newWeek)} new in 7 days`} />
        <Stat label="Signed in, 7 days" value={whole(o.signedInWeek)} hint={`${whole(o.signedInNow)} signed in now`} />
        <Stat label="Connected accounts" value={whole(o.verified)} hint={`${whole(o.pending)} waiting for the bio code`} />
        <Stat label="With an account" value={whole(o.withAccounts)} hint={`${whole(Math.max(0, o.people - o.withAccounts))} haven't connected one`} />
        <Stat label="In a campaign" value={whole(o.inCampaign)} hint="approved in at least one" />
        <Stat label="Sent clips" value={whole(o.withClips)} hint={`${whole(o.clips)} clips in all`} />
      </Stats>

      <div className="mt-14">
        <FilterRow>
          <Tabs
            base="/admin/website-clippers"
            param="filter"
            value={data.filter === "all" ? "ALL" : data.filter}
            options={Object.entries(CLIPPER_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)}
            query={query}
            label="Filter clippers"
          />
          <form className={searchForm} action="/admin/website-clippers">
            {query.filter && <input type="hidden" name="filter" value={query.filter} />}
            <select name="sort" defaultValue={data.sort} className="field !w-auto" aria-label="Sort by">
              {Object.entries(CLIPPER_SORTS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input name="q" defaultValue={sp.q} placeholder="Name or Discord id" aria-label="Name or Discord id" className="field" />
            <button className={searchButton}>Search</button>
          </form>
        </FilterRow>
      </div>

      {data.rows.length ? (
        <>
          <p className="mt-4 text-[0.9375rem] text-mute">{count(data.total, "clipper matches", "clippers match")}</p>
          <ul data-dm className="dm-list">
            {data.rows.map((c) => (
              <Clipper key={c.id} c={c} />
            ))}
          </ul>
        </>
      ) : (
        <Empty title="No one matches">Try another name, or a different filter.</Empty>
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/website-clippers", { ...query, page: p })} />
    </>
  );
}
