import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { campaignPeople, PEOPLE_FILTERS, PEOPLE_SORTS } from "@/lib/server/campaignPeople";
import { Empty, Note, PageTitle, Pager } from "@/components/app/Shell";
import { FilterRow, Tabs, qs, searchButton, searchForm } from "@/components/admin/Filters";
import { CampaignPeopleList } from "@/components/admin/CampaignPeopleList";
import { count, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "People in this campaign" };

export default async function CampaignPeoplePage({ params, searchParams }: PageProps<"/admin/campaigns/[id]/people">) {
  await requireAdmin();
  const { id } = await params;
  const sp = (await searchParams) as { show?: string; sort?: string; q?: string; page?: string };
  const [c, people] = await Promise.all([
    db.campaign.findFirst({ where: { id, guildId: guildId() }, select: { name: true, currency: true } }),
    campaignPeople(id, { filter: sp.show, sort: sp.sort, q: sp.q, page: Number(sp.page) || 1 }),
  ]);
  if (!c || !people) notFound();
  const base = `/admin/campaigns/${id}/people`;
  const query = { show: people.filter === "all" ? undefined : people.filter, sort: people.sort === "joined" ? undefined : people.sort, q: sp.q };
  const how = !people.requireAccounts ? "People join without accounts." : people.manual ? "You approve each account before they're in." : "Accounts that fit the rules are approved straight away.";
  return (
    <>
      <PageTitle title="People" back={{ href: `/admin/campaigns/${id}`, label: c.name }} sub={`${count(people.counts.in, "person", "people")} in ${c.name}. ${how}`} />
      <FilterRow>
        <Tabs
          base={base}
          param="show"
          value={people.filter === "all" ? "ALL" : people.filter}
          options={Object.entries(PEOPLE_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)}
          counts={Object.fromEntries(Object.entries(people.counts).map(([k, n]) => [k === "all" ? "ALL" : k, whole(n)]))}
          query={query}
          label="Filter people"
        />
        <form className={searchForm} action={base}>
          {query.show && <input type="hidden" name="show" value={query.show} />}
          <select name="sort" defaultValue={people.sort} className="field !w-auto" aria-label="Sort by">
            {Object.entries(PEOPLE_SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input name="q" defaultValue={sp.q} placeholder="Name, @account or id" aria-label="Name, account or Discord id" className="field" />
          <button className={searchButton}>Search</button>
        </form>
      </FilterRow>
      {people.rows.length ? (
        <CampaignPeopleList people={people} campaignId={id} currency={c.currency} />
      ) : (
        <Empty title={people.counts.all ? "No one matches" : "No one has joined yet"}>{people.counts.all ? "Try another name, or a different filter." : "People show here as soon as they join, apply or send a clip."}</Empty>
      )}
      <Pager page={people.page} pages={people.pages} href={(p) => qs(base, { ...query, page: p })} />
      <Note>
        Removing someone locks the campaign&apos;s content for them and stops them joining or sending clips here until you let them back in. Their clips, earnings and payouts stay, and they get a message with your reason.
      </Note>
    </>
  );
}
