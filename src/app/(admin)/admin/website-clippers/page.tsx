import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { CLIPPER_FILTERS, CLIPPER_SORTS, websiteClippers, websiteOverview, type WebsiteClipper } from "@/lib/server/websiteClippers";
import { PageTitle, Pager, Panel, Stat } from "@/components/app/Shell";
import { Tabs, qs } from "@/components/admin/Filters";
import { Avatar, Pill, PlatformGlyph, StatusPill } from "@/components/earn/bits";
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
      <dt className="text-[0.8rem] text-dim">{label}</dt>
      <dd className="mt-0.5 tabular-nums text-bone">{value}</dd>
    </div>
  );
}

/** One clipper: who they are, how they use the site, their accounts, campaigns, clips and money. */
function Clipper({ c }: { c: WebsiteClipper }) {
  const name = c.globalName || c.username;
  return (
    <li className="rounded-[18px] border border-line bg-panel">
      <div className="flex flex-wrap items-start gap-4 border-b border-line p-5">
        <Avatar src={c.avatarUrl} name={name} size={44} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <Link href={`/admin/users/${c.id}`} className="truncate text-[1.05rem] font-medium text-bone hover:text-signal">
              {name}
            </Link>
            <span className="text-[0.85rem] text-dim">@{c.username}</span>
            <NewMark seenKey="admin-clippers" at={c.first} />
            {isGoogleId(c.id) ? <Pill>Google sign-in</Pill> : c.joined == null ? <Pill>Not in the server</Pill> : c.hasLeft ? <Pill tone="bad">Left the server</Pill> : <Pill tone="live">In the server</Pill>}
            {c.signedIn && (
              <Pill tone="live" dot>
                Signed in now
              </Pill>
            )}
          </p>
          <p className="mt-1 text-[0.85rem] text-mute">
            On the site since {shortDate(c.first)}, last signed in {ago(c.last)}, {count(c.logins, "sign-in", "sign-ins")}. {device(c)}
            {c.country ? `, ${countryName(c.country)}` : ""}.
          </p>
          <p className="mt-0.5 text-[0.8rem] text-dim">{accountLabel(c.id)}</p>
        </div>
        <Link href={`/admin/users/${c.id}`} className="inline-flex h-9 shrink-0 items-center rounded-full border border-line-2 px-4 text-[0.875rem] text-bone hover:border-bone/40">
          Full record
        </Link>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-[1.4fr_1fr_auto]">
        <div className="min-w-0">
          <p className="mb-2 text-[0.85rem] text-mute">
            Accounts{c.verified > 0 && ` · ${compact(c.followers)} followers`}
          </p>
          {c.accounts.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {c.accounts.map((a) => (
                <li key={a.id}>
                  <a
                    href={a.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line-2 py-1 pl-2.5 pr-1.5 text-[0.85rem] text-bone hover:border-bone/40"
                  >
                    <PlatformGlyph platform={a.platform} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">@{a.handle}</span>
                    {a.followers != null && <span className="text-dim">{compact(a.followers)}</span>}
                    <StatusPill status={a.status} />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9rem] text-dim">No account connected yet.</p>
          )}
        </div>

        <div className="min-w-0">
          <p className="mb-2 text-[0.85rem] text-mute">Campaigns</p>
          {c.campaigns.length ? (
            <ul className="space-y-1.5">
              {c.campaigns.map((x) => (
                <li key={x.id} className="flex items-start justify-between gap-3 text-[0.9rem]">
                  <Link href={`/admin/campaigns/${x.id}`} className="min-w-0 break-words leading-snug text-bone hover:text-signal">
                    {x.name}
                  </Link>
                  <StatusPill status={x.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9rem] text-dim">Hasn&apos;t joined one.</p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[0.9375rem] lg:w-56">
          <Figure label="Approved / clips" value={`${whole(c.approved)}/${whole(c.clips)}`} />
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
      <PageTitle
        title="Website clippers"
        sub="Everyone who has signed in to the site with Discord or Google: when and from what, every account they've connected, the campaigns they're in, and their clips and earnings."
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Clippers on the site" value={whole(o.people)} hint={`${whole(o.newWeek)} new in 7 days`} />
        <Stat label="Signed in, 7 days" value={whole(o.signedInWeek)} hint={`${whole(o.signedInNow)} signed in now`} />
        <Stat label="Connected accounts" value={whole(o.verified)} hint={`${whole(o.pending)} waiting for the bio code`} />
        <Stat label="With an account" value={whole(o.withAccounts)} hint={`${whole(Math.max(0, o.people - o.withAccounts))} haven't connected one`} />
        <Stat label="In a campaign" value={whole(o.inCampaign)} hint="approved in at least one" />
        <Stat label="Sent clips" value={whole(o.withClips)} hint={`${whole(o.clips)} clips in all`} />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          base="/admin/website-clippers"
          param="filter"
          value={data.filter === "all" ? "ALL" : data.filter}
          options={Object.entries(CLIPPER_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)}
          query={query}
        />
        <form className="flex flex-wrap gap-2" action="/admin/website-clippers">
          {query.filter && <input type="hidden" name="filter" value={query.filter} />}
          <select name="sort" defaultValue={data.sort} className="field !h-10 !w-auto" aria-label="Sort by">
            {Object.entries(CLIPPER_SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input name="q" defaultValue={sp.q} placeholder="Name or Discord id" className="field !h-10 !w-56" />
          <button className="h-10 rounded-full border border-line-2 px-4 text-[0.9375rem] text-bone hover:border-bone/40">Apply</button>
        </form>
      </div>

      <p className="mb-3 text-[0.875rem] text-mute">{count(data.total, "clipper matches", "clippers match")}</p>
      {data.rows.length ? (
        <ul className="space-y-3">
          {data.rows.map((c) => (
            <Clipper key={c.id} c={c} />
          ))}
        </ul>
      ) : (
        <p className="rounded-[18px] border border-line bg-panel px-5 py-12 text-center text-mute">No one matches.</p>
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/website-clippers", { ...query, page: p })} />
    </>
  );
}
