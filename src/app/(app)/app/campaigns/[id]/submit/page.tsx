import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight, ExternalLink } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { getPublicCampaign, type CampaignDetail } from "@/lib/server/campaigns";
import { campaignStats, hasJoined, submitTargets, type MyCampaignStats } from "@/lib/server/clipper";
import { DeclineNote, SubmitClipForm } from "@/components/app/CampaignForms";
import { ClipAnalytics } from "@/components/app/AnalyticsUpload";
import { myClipAnalytics, type MyClipAnalytics } from "@/lib/server/clipAnalytics";
import { paysOut } from "@/lib/clipAnalytics";
import { BudgetCard } from "@/components/campaign/Parts";
import { Tabs } from "@/components/admin/Filters";
import { Meter } from "@/components/earn/Meter";
import { Pill, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { rateLine } from "@/components/earn/CampaignCard";
import { compact, money, shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;
// A paste of up to 100 clip links is checked one platform lookup at a time (5 in parallel).
export const maxDuration = 300;

export async function generateMetadata({ params }: PageProps<"/app/campaigns/[id]/submit">): Promise<Metadata> {
  const { id } = await params;
  const c = await getPublicCampaign(id).catch(() => null);
  return { title: c ? `Your clips in ${c.name}` : "Your clips" };
}

const FILTERS = [
  ["ALL", "All"],
  ["APPROVED", "Approved"],
  ["PENDING", "In review"],
  ["REJECTED", "Rejected"],
] as const;
type Filter = (typeof FILTERS)[number][0];

const inFilter = (status: string, f: Filter) => f === "ALL" || status === f || (f === "PENDING" && status === "FLAGGED");

function Tile({ label, value, note, tone = "text-bone" }: { label: string; value: string; note?: React.ReactNode; tone?: string }) {
  return (
    <div className="rounded-[20px] border border-line bg-panel p-5">
      <dt className="text-[0.9375rem] text-mute">{label}</dt>
      <dd className={`display mt-2 text-[1.9rem] leading-none tabular-nums ${tone}`}>{value}</dd>
      {note && <dd className="mt-3 text-[0.85rem] text-dim">{note}</dd>}
    </div>
  );
}

const CHIPS = [
  { key: "approved", dot: "bg-go", word: "approved" },
  { key: "pending", dot: "bg-flare", word: "in review" },
  { key: "rejected", dot: "bg-[#ef7a62]", word: "rejected" },
] as const;

function Totals({ c, m }: { c: CampaignDetail; m: MyCampaignStats }) {
  const cap = c.limits.maxPerCreator;
  return (
    <>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <Tile label="Estimated earnings" value={money(m.estimated, c.currency, { cents: true })} note={m.paid > 0 ? `${money(m.paid, c.currency, { cents: true })} paid out so far` : "From your approved views"} />
        <Tile label="Approved views" value={compact(m.approvedViews)} note={m.pendingViews > 0 ? `${compact(m.pendingViews)} more on clips in review` : `${compact(m.views)} views on all your clips`} />
        <div className="rounded-[20px] border border-line bg-panel p-5">
          <dt className="text-[0.9375rem] text-mute">Clips submitted</dt>
          <dd className="display mt-2 text-[1.9rem] leading-none tabular-nums text-bone">
            {whole(m.total)}
            {c.maxSubmissionsPerUser ? <span className="ml-1.5 text-[1rem] text-dim">of {c.maxSubmissionsPerUser}</span> : null}
          </dd>
          <dd>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.85rem] text-mute">
              {CHIPS.map(({ key, dot, word }) => (
                <li key={key} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
                  <span className="tabular-nums text-bone">{m[key]}</span> {word}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <Tile label="Your rank here" value={m.rank ? `#${m.rank.rank}` : "Not ranked"} note={m.rank ? `of ${whole(m.rank.of)} clippers with approved views` : "Get a clip approved to be ranked"} />
      </dl>
      {cap != null && cap > 0 && (
        <div className="mt-3 rounded-[20px] border border-line bg-panel p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[0.9375rem] text-mute">Most this campaign pays one clipper</p>
            <p className="tabular-nums text-bone">
              {money(Math.min(m.estimated, cap), c.currency, { cents: true })} <span className="text-dim">of {money(cap, c.currency, { cents: true })}</span>
            </p>
          </div>
          <Meter value={m.estimated / cap} ticks={60} height={14} className="mt-3" />
          {m.estimated >= cap && <p className="mt-3 text-[0.9rem] text-flare">You&apos;ve reached the cap. New views in this campaign won&apos;t add to your pay.</p>}
        </div>
      )}
    </>
  );
}

/** Where a clip stands against the campaign's minimum and per-clip cap. */
function ViewsNote({ c, views, status }: { c: CampaignDetail; views: number; status: string }) {
  if (status === "REJECTED") return null;
  const min = c.limits.minViewsForPayout ?? 0;
  if (min > 0 && views < min) {
    return (
      <span className="text-[0.8rem] text-mute">
        {compact(min - views)} views to the {compact(min)} minimum
      </span>
    );
  }
  if (c.maxViewsPerVideo && views > c.maxViewsPerVideo) {
    return <span className="text-[0.8rem] text-mute">Paid up to {compact(c.maxViewsPerVideo)} views</span>;
  }
  if (min > 0) {
    return (
      <span className="text-[0.8rem] text-mute">Minimum reached</span>
    );
  }
  return null;
}

function ClipList({ c, m, filter, query, analytics }: { c: CampaignDetail; m: MyCampaignStats; filter: Filter; query: Record<string, string | undefined>; analytics: Map<string, MyClipAnalytics> | null }) {
  const rows = m.clips.filter((s) => inFilter(s.status, filter));
  return (
    <section className="mt-6 rounded-[20px] border border-line bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="font-medium text-bone">Your clips in this campaign</h2>
        <Tabs base={`/app/campaigns/${c.id}/submit`} param="status" value={filter} options={FILTERS} query={query} />
      </div>
      {rows.length ? (
        <ul className="divide-y divide-line">
          {rows.map((s) => (
            <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-5 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:items-center">
              <PlatformGlyph platform={s.platform} className="mt-1 h-4 w-4 sm:mt-0" />
              <div className="min-w-0">
                <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[0.9375rem] text-bone hover:text-signal">
                  <span className="truncate">{s.originalUrl.replace(/^https?:\/\/(www\.)?/, "")}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
                </a>
                <p className="mt-0.5 text-[0.8rem] text-dim">
                  Clip {s.shortId}, sent {shortDate(s.createdAt)}
                </p>
                {s.reviewNote && <p className="mt-1 text-[0.85rem] text-mute">Note from the team: {s.reviewNote}</p>}
              </div>
              <div className="col-start-2 sm:col-start-auto sm:text-right">
                <p className="tabular-nums text-bone">{compact(s.viewsCount)} views</p>
                <ViewsNote c={c} views={s.viewsCount} status={s.status} />
                {s.uncountedViews > 0 && <p className="text-[0.8rem] text-dim">+{compact(s.uncountedViews)} after the campaign stopped, not paid</p>}
              </div>
              <div className="col-start-2 sm:col-start-auto">
                <StatusPill status={s.status} />
              </div>
              {analytics && s.status === "APPROVED" && (
                <div className="col-span-2 sm:col-span-3 sm:col-start-2">
                  <ClipAnalytics submissionId={s.id} report={analytics.get(s.id) ?? null} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-14 text-center text-mute">
          {m.total === 0 ? "No clips yet. Post on one of your accounts, then paste the link in the form." : "No clips with this status."}
        </p>
      )}
      {m.total > m.clips.length && (
        <p className="border-t border-line px-5 py-3 text-[0.85rem] text-dim">
          Showing your latest {m.clips.length} clips. <Link href="/app/clips" className="text-mute underline underline-offset-4 hover:text-bone">See all on My clips</Link>
        </p>
      )}
    </section>
  );
}

/**
 * What this campaign asks for: analytics for every approved clip, and how many are done. Earnings wait
 * on the clips that reach the minimum views (see paysOut); the rest are asked but hold nothing.
 */
function AnalyticsNotice({ c, m, analytics }: { c: CampaignDetail; m: MyCampaignStats; analytics: Map<string, MyClipAnalytics> }) {
  const approved = m.clips.filter((s) => s.status === "APPROVED");
  const holding = approved.filter((s) => paysOut(s.viewsCount, c.minViewsPerVideo) && analytics.get(s.id)?.status !== "APPROVED").length;
  const done = approved.filter((s) => analytics.get(s.id)?.status === "APPROVED").length;
  const back = approved.filter((s) => analytics.get(s.id)?.status === "REJECTED").length;
  const missing = approved.filter((s) => !analytics.has(s.id)).length;
  const finished = approved.length > 0 && done === approved.length;
  const paid = !holding && !finished && approved.length > 0; // only clips under the minimum are left
  return (
    <div className={`mt-6 rounded-[20px] border p-5 ${finished ? "border-go/40 bg-go/5" : "border-flare/40 bg-flare/5"}`}>
      <h2 className="font-medium text-bone">{finished ? "Your analytics are all approved" : "Upload your analytics"}</h2>
      <p className="mt-1 text-[0.9375rem] text-mute">
        {finished
          ? "Your earnings in this campaign can now be paid out."
          : approved.length
            ? `This campaign needs screenshots or a screen recording of the analytics and audience demographics for each approved clip. Your earnings here are paid once they're approved${paid ? "; clips under the minimum views don't hold them" : ""}. ${done} of ${approved.length} approved${missing ? `, ${missing} not uploaded yet` : ""}${back ? `, ${back} sent back` : ""}.`
            : "This campaign needs the analytics for each clip once it's approved. You can upload them from here as soon as a clip is approved."}
      </p>
    </div>
  );
}

const ACCOUNT_STATUS: Record<string, { label: string; tone: "live" | "warn" | "bad" }> = {
  APPROVED: { label: "Approved", tone: "live" },
  PENDING: { label: "In review", tone: "warn" },
  REJECTED: { label: "Declined", tone: "bad" },
};

function Accounts({ c, m }: { c: CampaignDetail; m: MyCampaignStats }) {
  return (
    <div className="rounded-[22px] border border-line bg-panel p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium text-bone">Your accounts here</h2>
        {c.requireAccounts && c.status === "ACTIVE" && (
          <Link href={`/app/campaigns/${c.id}`} className="text-[0.9rem] text-mute underline-offset-4 hover:text-bone hover:underline">
            Add accounts
          </Link>
        )}
      </div>
      {!c.requireAccounts ? (
        <p className="mt-2 text-[0.9375rem] text-mute">This campaign doesn&apos;t need connected accounts. Post from any of your pages.</p>
      ) : m.accounts.length ? (
        <ul className="mt-3 space-y-2">
          {m.accounts.map((a) => {
            const st = ACCOUNT_STATUS[a.status] ?? { label: a.status, tone: "warn" as const };
            return (
              <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3">
                <PlatformGlyph platform={a.platform} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-bone">@{a.handle}</span>
                  <span className="block text-[0.8rem] text-dim">{a.verified ? (a.followers != null ? `${compact(a.followers)} followers` : "Verified") : "No longer verified"}</span>
                </span>
                <Pill tone={st.tone}>{st.label}</Pill>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-[0.9375rem] text-mute">No accounts in this campaign yet.</p>
      )}
      {c.requireAccounts && m.declineNote && (
        <DeclineNote note={m.declineNote} />
      )}
      {c.requireAccounts && m.accounts.some((a) => a.status === "APPROVED") && (
        <p className="mt-3 text-[0.85rem] text-dim">Only clips posted from an approved account count here.</p>
      )}
    </div>
  );
}

function Terms({ c }: { c: CampaignDetail }) {
  const rate = rateLine(c);
  const rows: [string, string][] = [
    ["Rate", `${rate.big} ${rate.small}`],
    ["Minimum views per clip", c.limits.minViewsForPayout ? whole(c.limits.minViewsForPayout) : "None"],
    ["Max payout per clip", c.limits.maxPerVideo != null ? money(c.limits.maxPerVideo, c.currency, { cents: true }) : "No cap"],
    ["Max payout per clipper", c.limits.maxPerCreator != null ? money(c.limits.maxPerCreator, c.currency, { cents: true }) : "No cap"],
  ];
  if (c.endsAt) rows.push(["Ends", shortDate(c.endsAt)]);
  return (
    <dl className="rounded-[22px] border border-line bg-panel px-5 py-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-line py-3 text-[0.9375rem] last:border-b-0">
          <dt className="text-mute">{k}</dt>
          <dd className="text-right text-bone">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function SubmitPage({ params, searchParams }: PageProps<"/app/campaigns/[id]/submit">) {
  const { id } = await params;
  const viewer = await requireViewer(`/app/campaigns/${id}/submit`);
  const sp = (await searchParams) as { status?: string };
  const [c, joined] = await Promise.all([getPublicCampaign(id), hasJoined(id, viewer.id)]);
  if (!c) notFound();
  if (!joined) redirect(`/app/campaigns/${id}`);
  const [m, targets, analytics] = await Promise.all([
    campaignStats(viewer.id, id),
    submitTargets(viewer.id, id),
    c.analyticsRequired ? myClipAnalytics(viewer.id, id) : null,
  ]);
  if (!m) notFound();
  const filter: Filter = FILTERS.some(([k]) => k === sp.status) ? (sp.status as Filter) : "ALL";
  const live = c.status === "ACTIVE";
  const full = c.maxSubmissionsPerUser != null && c.maxSubmissionsPerUser > 0 && m.total >= c.maxSubmissionsPerUser;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex min-w-0 items-center gap-2 text-[0.9375rem] text-mute">
        <Link href="/app/campaigns" className="shrink-0 hover:text-bone">
          My campaigns
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-dim" aria-hidden />
        <Link href={`/app/campaigns/${c.id}`} className="truncate hover:text-bone">
          {c.name}
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-dim" aria-hidden />
        <span className="shrink-0 text-bone">Your clips</span>
      </nav>

      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="display text-[clamp(2rem,4vw,3rem)] leading-[1.05]">Your clips</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2.5 text-mute">
            <span className="truncate">{c.name}</span>
            <StatusPill status={c.status} />
          </p>
        </div>
        <Link href={`/app/campaigns/${c.id}`} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
          Campaign rules
        </Link>
      </div>

      {/* The form comes first on narrow screens, where "Submit a clip" lands you; on wide ones it sits top right. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:grid-rows-[auto_1fr] xl:items-start">
        <section aria-label="Submit a clip" className="xl:col-span-4 xl:col-start-9 xl:row-start-1">
          <div className="rounded-[22px] border border-line bg-panel p-5">
            <h2 className="font-medium text-bone">Submit a clip</h2>
            {!live ? (
              <p className="mt-2 text-[0.9375rem] text-mute">{c.status === "PAUSED" ? (c.analyticsRequired ? "This campaign is collecting analytics and isn't taking new clips." : "This campaign is paused. You can submit again once it's live.") : "This campaign has ended and isn't taking clips."}</p>
            ) : !targets.length ? (
              <p className="mt-2 text-[0.9375rem] text-mute">This campaign isn&apos;t taking clips right now.</p>
            ) : full ? (
              <p className="mt-2 text-[0.9375rem] text-mute">You&apos;ve sent {c.maxSubmissionsPerUser} clips, the most this campaign takes from one clipper.</p>
            ) : (
              <>
                <p className="mb-4 mt-1 text-[0.9375rem] text-mute">
                  Post it on {c.requireAccounts ? "one of your approved accounts" : "your page"} first, then paste the video link.
                  {c.maxSubmissionsPerUser ? ` ${c.maxSubmissionsPerUser - m.total} of ${c.maxSubmissionsPerUser} clips left.` : ""}
                </p>
                <SubmitClipForm targets={targets} fixed />
              </>
            )}
          </div>
        </section>

        <div className="min-w-0 xl:col-span-8 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <Totals c={c} m={m} />
          {analytics && <AnalyticsNotice c={c} m={m} analytics={analytics} />}
          <ClipList c={c} m={m} filter={filter} query={sp} analytics={analytics} />
        </div>

        <aside className="space-y-4 xl:col-span-4 xl:col-start-9 xl:row-start-2">
          <BudgetCard c={c} />
          <Accounts c={c} m={m} />
          <Terms c={c} />
        </aside>
      </div>
    </>
  );
}
