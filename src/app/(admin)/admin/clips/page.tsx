import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck, Clapperboard, Plus, Search } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { adminCampaign, adminCampaigns, adminSubmissions, campaignClipCounts, campaignClippers } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { PageTitle, Pager, Empty } from "@/components/app/Shell";
import { ClipGrid } from "@/components/admin/ClipGrid";
import { toClipRows } from "@/components/admin/clipRows";
import { AdminCampaignCard } from "@/components/admin/AdminCampaignCard";
import { Tabs, qs } from "@/components/admin/Filters";
import { LinkPending } from "@/components/admin/LinkPending";
import { CampaignArt } from "@/components/campaign/Art";
import { StatusPill } from "@/components/earn/bits";
import { PLATFORMS, platformInfo } from "@/lib/platforms";
import { compact, whole } from "@/lib/format";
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
    <form className="flex flex-wrap gap-2" action="/admin/clips">
      {sp.campaign && <input type="hidden" name="campaign" value={sp.campaign} />}
      {sp.status && <input type="hidden" name="status" value={sp.status} />}
      {sp.user && <input type="hidden" name="user" value={sp.user} />}
      <select name="platform" defaultValue={sp.platform ?? ""} className="field !h-10 !w-auto">
        <option value="">All platforms</option>
        {PLATFORMS.map((p) => (
          <option key={p} value={p}>
            {platformInfo[p].short}
          </option>
        ))}
      </select>
      <label className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" aria-hidden />
        <span className="sr-only">Search clips</span>
        <input name="q" defaultValue={sp.q ?? ""} placeholder={placeholder} className="field !h-10 !w-64 !pl-10" />
      </label>
      <button type="submit" className="h-10 rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40">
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
        sub={waiting ? `${whole(waiting)} clips are waiting for review. Open a campaign to see its clips and review them there.` : "Nothing is waiting for review. Open a campaign to see its clips."}
      />
      <div className="mb-5">
        <SearchBox sp={sp} placeholder="Find a clip by id, link, handle or clipper" />
      </div>
      {sorted.length ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
  const eligibleTab = status === "ELIGIBLE";
  const link = (s: string) => qs("/admin/clips", { campaign: id, status: s, platform: sp.platform, q: sp.q, user: sp.user });

  return (
    <>
      <Link href="/admin/clips" className="mb-5 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All campaigns
      </Link>
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-line">
          <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="56px" />
        </span>
        <div className="min-w-0">
          <h1 className="display flex flex-wrap items-center gap-3 text-[clamp(1.8rem,3.6vw,2.6rem)] leading-tight">
            {c.name} <StatusPill status={c.status} />
          </h1>
          <p className="mt-1 text-mute">
            {c.brandName || "No brand"}, updated {c.updatedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <span className="flex-1" />
        <Link href={`/admin/campaigns/${c.id}`} className="inline-flex h-10 items-center rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40">
          Campaign overview
        </Link>
        <SyncViewsButtons campaignId={c.id} />
      </header>

      <details className="group mb-6 rounded-2xl border border-line bg-panel/60 open:p-5 [&:not([open])]:px-5 [&:not([open])]:py-3.5">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-bone [&::-webkit-details-marker]:hidden">
          <Plus className="h-4 w-4 text-signal transition-transform group-open:rotate-45" aria-hidden />
          Add clips for a clipper
        </summary>
        <p className="mb-4 mt-2 text-[0.9rem] text-mute">Submit on someone&apos;s behalf. Clipper limits and the account check don&apos;t apply, but the same video can&apos;t be added twice.</p>
        <AddClipsForm campaignId={c.id} clippers={clippers} />
      </details>

      <nav aria-label="Videos" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        <ViewTab href={link("ALL")} active={!eligibleTab} icon={<Clapperboard className="h-4 w-4" aria-hidden />} label="All videos" count={counts.ALL} />
        {minViews > 0 && <ViewTab href={link("ELIGIBLE")} active={eligibleTab} icon={<CircleCheck className="h-4 w-4" aria-hidden />} label="Eligible videos" count={counts.ELIGIBLE} good />}
      </nav>
      {eligibleTab && <p className="mb-4 text-[0.9rem] text-mute">Approved and pending clips with at least {whole(minViews)} views, the campaign&apos;s minimum per video.</p>}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {!eligibleTab && (
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {chips.map(([k, label]) => (
              <Link
                key={k}
                href={link(k)}
                scroll={false}
                role="tab"
                aria-selected={status === k}
                className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[0.9rem] transition-colors ${
                  status === k ? "bg-signal font-medium text-ink" : "bg-panel-2 text-bone hover:bg-panel-3"
                }`}
              >
                {label}
                <span className={`rounded-md px-1.5 text-[0.8rem] tabular-nums ${status === k ? "bg-ink/20" : "bg-bone/[0.08] text-mute"}`}>{whole(counts[k])}</span>
                <LinkPending />
              </Link>
            ))}
          </div>
        )}
        <SearchBox sp={sp} placeholder="Search id, link, handle or clipper" />
      </div>

      <ClipGrid rows={toClipRows(data.rows)} showCampaign={false} />
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/clips", { ...sp, page: p })} />
    </>
  );
}

function ViewTab({ href, active, icon, label, count, good }: { href: string; active: boolean; icon: React.ReactNode; label: string; count: number; good?: boolean }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={`-mb-px inline-flex h-12 shrink-0 items-center gap-2 border-b-2 px-3 text-[0.95rem] transition-colors ${active ? "border-signal text-bone" : "border-transparent text-mute hover:text-bone"}`}
    >
      {icon}
      {label}
      <span className={`rounded-md px-1.5 text-[0.8rem] tabular-nums ${good ? "bg-[#2fa866]/20 text-[#5fd393]" : "bg-bone/[0.08] text-bone"}`}>{whole(count)}</span>
      <LinkPending />
    </Link>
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
      <Link href="/admin/clips" className="mb-5 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All campaigns
      </Link>
      <PageTitle title={who ? `${who}'s clips` : "Search results"} sub={`${whole(data.total)} clips${sp.q ? ` matching "${sp.q}"` : ""}, across every campaign.`} />
      <div className="mb-5 flex flex-col gap-3">
        <Tabs base="/admin/clips" param="status" value={status} options={STATUSES} query={sp} />
        <SearchBox sp={sp} placeholder="Search id, link, handle or clipper" />
      </div>
      <ClipGrid rows={toClipRows(data.rows)} />
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/clips", { ...sp, page: p })} />
    </>
  );
}
