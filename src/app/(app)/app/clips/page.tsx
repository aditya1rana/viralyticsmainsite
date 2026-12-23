import Link from "next/link";
import { Play } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { mySubmissions, submitTargets } from "@/lib/server/clipper";
import { Empty, PageTitle, Pager } from "@/components/app/Shell";
import { Disclosure } from "@/components/app/Disclosure";
import { TabStrip } from "@/components/admin/TabStrip";
import { SubmitClipForm } from "@/components/app/CampaignForms";
import { MemberNotice } from "@/components/app/MemberNotice";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ClipThumb } from "@/components/earn/ClipThumb";
import { NewSince } from "@/components/app/NewSince";
import { ClipAnalytics } from "@/components/app/AnalyticsUpload";
import { askedClips, needsUpload, withReport, type AskedClip } from "@/lib/server/clipAnalytics";
import { compact, money, shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;
// A paste of up to 100 clip links is checked one platform lookup at a time (5 in parallel).
export const maxDuration = 300;

export const metadata = { title: "My clips" };

const TABS = [
  ["ALL", "All"],
  ["PENDING", "In review"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Rejected"],
] as const;

const host = (url: string) => url.replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\/$/, "");

const ANALYTICS_LABEL = {
  NONE: { text: "Analytics needed", tone: "text-flare" },
  REJECTED: { text: "Analytics sent back", tone: "text-[#ff9a80]" },
  PENDING: { text: "Analytics in review", tone: "text-mute" },
  APPROVED: { text: "Analytics approved", tone: "text-go" },
} as const;

/**
 * Approved clips whose campaign asks for analytics, with the uploader for each. Clips that still need
 * an upload come first; approved ones aren't listed, only counted.
 */
async function AnalyticsToDo({ clips }: { clips: AskedClip[] }) {
  const open = clips.filter((c) => c.analytics?.status !== "APPROVED").toSorted((a, b) => Number(needsUpload(b)) - Number(needsUpload(a)));
  if (!open.length) return null;
  const reports = await Promise.all(open.map(withReport));
  const done = clips.length - open.length;
  const toUpload = open.filter(needsUpload).length;
  return (
    <section id="analytics" aria-labelledby="analytics-title" className="mb-12 scroll-mt-24 border-l-2 border-flare py-1 pl-5">
      <h2 id="analytics-title" className="wide text-[1.25rem] font-semibold text-bone">
        {toUpload ? `Upload analytics for ${toUpload} clip${toUpload === 1 ? "" : "s"}` : "Your analytics are with the team"}
      </h2>
      <p className="mt-1 max-w-[70ch] text-[0.9375rem] text-mute">
        These campaigns ask for each approved clip&apos;s analytics: screenshots of its analytics and audience demographics, or a screen recording. Your earnings there are paid once the team approves them.
        {done ? ` ${done} of ${clips.length} approved so far.` : ""}
      </p>
      <ul className="mt-5 divide-y divide-line [&>li]:py-4">
        {open.map((c, i) => (
          <li key={c.id}>
            <p className="mb-2 min-w-0 text-[0.9688rem] sm:flex sm:items-center sm:gap-2.5">
              <a href={c.originalUrl} target="_blank" rel="noopener noreferrer" className="hit flex min-w-0 items-center gap-2 text-bone transition-colors hover:text-signal">
                <PlatformGlyph platform={c.platform} className="h-4 w-4 shrink-0" />
                <span className="truncate">{host(c.originalUrl)}</span>
              </a>
              <span className="mt-1 block shrink-0 text-dim sm:mt-0">
                {c.campaign.name}, {compact(c.viewsCount)} views
              </span>
            </p>
            <ClipAnalytics submissionId={c.id} report={reports[i]} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ClipsPage({ searchParams }: PageProps<"/app/clips">) {
  const viewer = await requireViewer("/app/clips");
  const sp = (await searchParams) as { status?: string; page?: string };
  const status = TABS.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [data, live, asked] = await Promise.all([mySubmissions(viewer.id, { status, page: Number(sp.page) || 1 }), submitTargets(viewer.id), askedClips(viewer.id)]);
  const analyticsOf = new Map(asked.map((c) => [c.id, ANALYTICS_LABEL[c.analytics?.status ?? "NONE"]]));
  const href = (p: number, s = status) => {
    const q = new URLSearchParams({ ...(s !== "ALL" ? { status: s } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString();
    return q ? `/app/clips?${q}` : "/app/clips";
  };

  return (
    <>
      {!viewer.canClip && <MemberNotice next="/app/clips" />}
      <PageTitle title="My clips" sub="Every clip you've sent, with its views, review status and what it's earned." />
      <div className="grid grid-cols-1 gap-x-14 gap-y-10 xl:grid-cols-12">
        <aside className="xl:order-2 xl:col-span-4">
          <div className="xl:sticky xl:top-[92px]">
            <Disclosure label="Submit a clip">
              <div className="xl:drule xl:pt-5">
                <h2 className="wide mb-4 text-[1.25rem] font-semibold text-bone">Submit a clip</h2>
                {!viewer.canClip ? (
                  <p className="text-mute">Join the Discord server first.</p>
                ) : live.length ? (
                  <SubmitClipForm targets={live} />
                ) : (
                  <p className="text-mute">
                    You can submit to live campaigns you&apos;ve joined.{" "}
                    <Link href="/app/discover" className="hit text-bone underline underline-offset-4">
                      Find one to join
                    </Link>
                  </p>
                )}
              </div>
            </Disclosure>
          </div>
        </aside>

        <div className="min-w-0 xl:col-span-8">
          {(status === "ALL" || status === "APPROVED") && <AnalyticsToDo clips={asked} />}
          <TabStrip label="Filter clips" value={status} items={TABS.map(([k, label]) => ({ key: k, label, href: href(1, k), count: status === k ? whole(data.total) : undefined }))} />

          {data.rows.length ? (
            <ul data-dm className="dm-list" key={`${status}-${data.page}`}>
              {data.rows.map((s) => {
                const est = s.status === "APPROVED" ? (s.viewsCount / 1000) * Number(s.campaign.cpmRate ?? 0) + Number(s.campaign.payPerApproved ?? 0) : null;
                const min = s.campaign.minViewsPerVideo ?? 0;
                const short = min > 0 && s.status !== "REJECTED" && s.viewsCount < min;
                const need = analyticsOf.get(s.id);
                return (
                  <li key={s.id} className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-4 border-b border-line py-5 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:gap-x-6">
                    <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="group relative aspect-[3/4] self-start overflow-hidden rounded-[10px]" aria-label={`Open clip ${s.shortId}`}>
                      <span className="absolute inset-0 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]">
                        <ClipThumb src={s.thumbnailUrl} platform={s.platform} />
                      </span>
                      <span className="absolute inset-0 grid place-items-center bg-ink/45 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden>
                        <Play className="h-6 w-6 fill-current text-bone" />
                      </span>
                    </a>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-baseline gap-x-2">
                        <span className="display text-[2.1rem] leading-none tabular-nums text-bone">{compact(s.viewsCount)}</span>
                        <span className="text-[0.9375rem] text-mute">views</span>
                        {/* On phones the money sits beside the views; wider rows give it its own column. */}
                        {est != null && <span className="ml-auto text-[1.0625rem] tabular-nums text-bone sm:hidden">{money(est, s.campaign.currency, { cents: true })}</span>}
                      </p>
                      <Link href={`/app/campaigns/${s.campaign.id}/submit`} className="hit mt-2.5 block truncate text-[1.0313rem] text-bone transition-colors hover:text-signal">
                        {s.campaign.name}
                      </Link>
                      <p className="mt-1 flex min-w-0 items-center gap-2 text-[0.9rem] text-dim">
                        <PlatformGlyph platform={s.platform} className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {s.creatorHandle ? `@${s.creatorHandle}, ` : ""}
                          Sent {shortDate(s.createdAt)}
                        </span>
                      </p>
                      <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="hit mt-1 block truncate text-[0.9rem] text-mute underline decoration-line-2 underline-offset-4 transition-colors hover:text-bone">
                        {host(s.originalUrl)}
                      </a>
                      <p className="mt-2.5 flex flex-wrap items-center gap-2 sm:hidden">
                        <StatusPill status={s.status === "FLAGGED" ? "PENDING" : s.status} />
                        <NewSince seenKey="clips" at={s.reviewedAt} label="Updated" />
                      </p>
                      {short && <p className="mt-2 text-[0.9rem] text-mute">{compact(min - s.viewsCount)} more views until it pays</p>}
                      {s.uncountedViews > 0 && <p className="mt-2 text-[0.9rem] text-dim">{compact(s.uncountedViews)} more views after the campaign stopped, not paid</p>}
                      {s.status === "REJECTED" && s.reviewNote && <p className="mt-2 border-l-2 border-[#ff7a5c] pl-3 text-[0.9375rem] leading-snug text-bone/85">{s.reviewNote}</p>}
                      {need && (
                        <Link href={href(1, "APPROVED") + "#analytics"} className={`hit mt-2 inline-block text-[0.9375rem] hover:underline ${need.tone}`}>
                          {need.text}
                        </Link>
                      )}
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="flex items-center justify-end gap-2">
                        <NewSince seenKey="clips" at={s.reviewedAt} label="Updated" />
                        <StatusPill status={s.status === "FLAGGED" ? "PENDING" : s.status} />
                      </p>
                      {est != null && <p className="display mt-4 text-[1.35rem] tabular-nums text-bone">{money(est, s.campaign.currency, { cents: true })}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="pt-6">
              <Empty title={status === "ALL" ? "No clips yet" : "No clips with this status"}>{status === "ALL" ? "Post a clip on one of your accounts, then paste the link in the form." : "Try another filter."}</Empty>
            </div>
          )}
          <Pager page={data.page} pages={data.pages} href={(p) => href(p)} />
        </div>
      </div>
    </>
  );
}
