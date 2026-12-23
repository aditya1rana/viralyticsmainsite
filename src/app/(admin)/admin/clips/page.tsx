import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { adminCampaign, adminCampaigns, adminSubmissions, campaignClipCounts, campaignClippers } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { PageTitle, Pager, Empty } from "@/components/app/Shell";
import { CampaignArt } from "@/components/campaign/Art";
import { ClipGrid } from "@/components/admin/ClipGrid";
import { toClipRows } from "@/components/admin/clipRows";
import { AdminCampaignCard } from "@/components/admin/AdminCampaignCard";
import { FilterRow, Tabs, qs, searchButton, searchForm } from "@/components/admin/Filters";
import { TabStrip } from "@/components/admin/TabStrip";
import { ghostButton } from "@/components/app/Cards";
import { Fold } from "@/components/app/Rows";
import { StatusPill } from "@/components/earn/bits";
import { PLATFORMS, platformInfo } from "@/lib/platforms";
import { compact, count, plural, shortDate, whole } from "@/lib/format";
import { SyncViewsButtons } from "@/components/admin/ViewSync";
import { AddClipsForm } from "@/components/admin/AddClipsForm";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Clips" };

type Query = Record<string, string | undefined>;

const STATUSES = [["ALL", "All"], ["PENDING", "Pending"], ["FLAGGED", "Flagged"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"]] as const;

/**
 * Clips are reviewed one campaign at a time: the page opens on the campaigns, each with what's
 * waiting in it, and a campaign opens its clips as cards. Searching, or following a clipper's link,
 * lists clips across campaigns.
 */
export default async function AdminClips({ searchParams }: PageProps<"/admin/clips">) {
  await requireAdmin();
  const sp = (await searchParams) as Query;
  if (sp.campaign) return <CampaignClips id={sp.campaign} sp={sp} />;
  if (sp.q || sp.user) return <ClipSearch sp={sp} />;
  return <CampaignPicker sp={sp} />;
}

function SearchBox({ sp, placeholder }: { sp: Query; placeholder: string }) {
  return (
    <form className={searchForm} action="/admin/clips">
      {sp.campaign && <input type="hidden" name="campaign" value={sp.campaign} />}
      {sp.status && <input type="hidden" name="status" value={sp.status} />}
      {sp.user && <input type="hidden" name="user" value={sp.user} />}
      <select name="platform" aria-label="Platform" defaultValue={sp.platform ?? ""} className="field !w-auto">
        <option value="">All platforms</option>
        {PLATFORMS.map((p) => (
          <option key={p} value={p}>
            {platformInfo[p].short}
          </option>
        ))}
      </select>
      <label className="relative min-w-0">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" aria-hidden />
        <span className="sr-only">Search clips</span>
        <input name="q" defaultValue={sp.q ?? ""} placeholder={placeholder} className="field !pl-10" />
      </label>
      <button type="submit" className={searchButton}>
        Search
      </button>
    </form>
  );
}

async function CampaignPicker({ sp }: { sp: Query }) {
  const list = await adminCampaigns();
  const sorted = list.toSorted((a, b) => b.toReview - a.toReview);
  const waiting = list.reduce((n, c) => n + c.toReview, 0);
  return (
    <>
      <PageTitle
        title="Clips"
        sub={waiting ? `${count(waiting, "clip is", "clips are")} waiting for review. Open a campaign to see its clips and review them there.` : "Nothing is waiting for review. Open a campaign to see its clips."}
      />
      <div className="mb-10">
        <SearchBox sp={sp} placeholder="Find a clip by id, link, handle or clipper" />
      </div>
      {sorted.length ? (
        <ul data-dm className="dm-list grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 sm:gap-y-14 xl:grid-cols-3">
          {sorted.map((c) => (
            <AdminCampaignCard key={c.id} c={c} href={qs("/admin/clips", { campaign: c.id, status: sp.status })} />
          ))}
        </ul>
      ) : (
        <Empty title="No campaigns yet">Clips show up here once a campaign is running.</Empty>
      )}
    </>
  );
}

async function CampaignClips({ id, sp }: { id: string; sp: Query }) {
  const c = await adminCampaign(id);
  if (!c) notFound();
  const minViews = c.minViewsPerVideo;
  const chips: (readonly [keyof Awaited<ReturnType<typeof campaignClipCounts>>, string])[] = [
    ["ALL", "All"],
    ["PENDING", "Pending"],
    ["APPROVED", "Approved"],
    ["REJECTED", "Rejected"],
    ["FLAGGED", "Flagged"],
    ...(minViews > 0 ? ([["ELIGIBLE", `≥ ${compact(minViews)} views`], ["BELOW", "Below minimum"]] as const) : []),
  ];
  const status = chips.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [counts, data, clippers] = await Promise.all([
    campaignClipCounts(id, minViews),
    adminSubmissions({ campaign: id, status, minViews, platform: sp.platform, q: sp.q, user: sp.user, page: Number(sp.page) || 1 }),
    campaignClippers(id),
  ]);
  const link = (s: string) => qs("/admin/clips", { campaign: id, status: s, platform: sp.platform, q: sp.q, user: sp.user });

  return (
    <>
      <PageTitle
        title={c.name}
        back={{ href: "/admin/clips", label: "All campaigns" }}
        sub={
          <span className="flex items-center gap-4">
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px]">
              <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="56px" />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <StatusPill status={c.status} />
                {counts.PENDING ? `${count(counts.PENDING, "clip", "clips")} to review` : "Nothing to review"}
              </span>
              <span className="mt-1 block text-[0.9375rem] text-dim">
                {c.brandName || "No brand"}, updated {shortDate(c.updatedAt)}
              </span>
            </span>
          </span>
        }
        action={
          <>
            <Link href={`/admin/campaigns/${c.id}`} className={`${ghostButton} !h-11 !px-5`}>
              Campaign overview
            </Link>
            <SyncViewsButtons campaignId={c.id} />
          </>
        }
      />

      <Fold title="Add clips for a clipper" hint="Submit on someone's behalf. Clipper limits and the account check don't apply, but the same video can't be added twice." className="mb-8">
        <AddClipsForm campaignId={c.id} clippers={clippers} />
      </Fold>

      <div className="mb-3">
        <TabStrip
          label="Which videos"
          value={status === "ELIGIBLE" ? "ELIGIBLE" : "ALL"}
          items={[
            { key: "ALL", label: "All videos", href: link("ALL"), count: whole(counts.ALL) },
            // Without a minimum every clip can be paid, so there's nothing to tell apart.
            ...(minViews > 0 ? [{ key: "ELIGIBLE", label: "Eligible videos", href: link("ELIGIBLE"), count: whole(counts.ELIGIBLE) }] : []),
          ]}
        />
      </div>
      <FilterRow>
        <TabStrip label="Filter clips" value={status} items={chips.map(([k, label]) => ({ key: k, label, href: link(k), count: whole(counts[k]) }))} />
        <SearchBox sp={sp} placeholder="Search id, link, handle or clipper" />
      </FilterRow>
      {status === "ELIGIBLE" && <p className="mt-4 text-[0.9375rem] text-mute">Approved and pending clips with at least {whole(minViews)} views, the campaign&apos;s minimum per video.</p>}

      <div className="mt-3">
        <ClipGrid key={`${status}-${sp.q ?? ""}-${sp.platform ?? ""}-${data.page}`} rows={toClipRows(data.rows)} showCampaign={false} />
      </div>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/clips", { ...sp, page: p })} />
    </>
  );
}

async function ClipSearch({ sp }: { sp: Query }) {
  const status = STATUSES.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [data, user] = await Promise.all([
    adminSubmissions({ status, platform: sp.platform, q: sp.q, user: sp.user, page: Number(sp.page) || 1 }),
    sp.user ? db.user.findUnique({ where: { id: sp.user }, select: { username: true, globalName: true } }) : null,
  ]);
  const who = user ? user.globalName || user.username : null;
  return (
    <>
      <PageTitle
        title={who ? `${who}'s clips` : "Search results"}
        back={{ href: "/admin/clips", label: "All campaigns" }}
        sub={`${whole(data.total)} ${plural(data.total, "clip", "clips")}${sp.q ? ` matching "${sp.q}"` : ""}, across every campaign.`}
      />
      <FilterRow>
        <Tabs base="/admin/clips" param="status" value={status} options={STATUSES} query={sp} />
        <SearchBox sp={sp} placeholder="Search id, link, handle or clipper" />
      </FilterRow>
      <div className="mt-3">
        <ClipGrid key={`${status}-${sp.q ?? ""}-${sp.platform ?? ""}-${data.page}`} rows={toClipRows(data.rows)} />
      </div>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/clips", { ...sp, page: p })} />
    </>
  );
}
