import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { mySubmissions, submitTargets } from "@/lib/server/clipper";
import { PageTitle, Panel, Pager } from "@/components/app/Shell";
import { SubmitClipForm } from "@/components/app/CampaignForms";
import { MemberNotice } from "@/components/app/MemberNotice";
import { PlatformGlyph } from "@/components/earn/bits";
import { NewSince } from "@/components/app/NewSince";
import { ClipAnalytics } from "@/components/app/AnalyticsUpload";
import { askedClips, needsUpload, withReport, type AskedClip } from "@/lib/server/clipAnalytics";
import { compact, money, shortDate } from "@/lib/format";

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

// A dot beside the word: the word carries the state, the dot lets a grid of clips be scanned.
const STATUS = {
  APPROVED: { label: "Approved", dot: "bg-go" },
  PENDING: { label: "In review", dot: "bg-flare" },
  FLAGGED: { label: "In review", dot: "bg-flare" },
  REJECTED: { label: "Rejected", dot: "bg-[#ef7a62]" },
} as const;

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
    <section id="analytics" aria-labelledby="analytics-title" className="mb-8 scroll-mt-24 rounded-[20px] border border-flare/40 bg-flare/5 p-5">
      <h2 id="analytics-title" className="font-medium text-bone">
        {toUpload ? `Upload analytics for ${toUpload} clip${toUpload === 1 ? "" : "s"}` : "Your analytics are with the team"}
      </h2>
      <p className="mt-1 max-w-[70ch] text-[0.9375rem] text-mute">
        These campaigns ask for each approved clip&apos;s analytics: screenshots of its analytics and audience demographics, or a screen recording. Your earnings there are paid once the team approves them.
        {done ? ` ${done} of ${clips.length} approved so far.` : ""}
      </p>
      <ul className="mt-4 space-y-4">
        {open.map((c, i) => (
          <li key={c.id}>
            <p className="mb-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.9rem]">
              <PlatformGlyph platform={c.platform} className="h-4 w-4 shrink-0" />
              <a href={c.originalUrl} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-bone hover:text-signal">
                {host(c.originalUrl)}
              </a>
              <span className="text-dim">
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
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8 2xl:col-span-9">
          {(status === "ALL" || status === "APPROVED") && <AnalyticsToDo clips={asked} />}
          <div className="mb-5 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter clips">
            {TABS.map(([k, label]) => (
              <Link
                key={k}
                href={href(1, k)}
                role="tab"
                aria-selected={status === k}
                className={`inline-flex h-9 items-center rounded-full px-4 text-[0.9rem] transition-colors ${status === k ? "bg-bone text-ink" : "bg-bone/[0.05] text-mute hover:text-bone"}`}
              >
                {label}
              </Link>
            ))}
            <span className="ml-auto text-[0.875rem] text-dim">
              {data.total} clip{data.total === 1 ? "" : "s"}
            </span>
          </div>

          {data.rows.length ? (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 2xl:grid-cols-4">
              {data.rows.map((s) => {
                const st = STATUS[s.status as keyof typeof STATUS] ?? STATUS.PENDING;
                const est = s.status === "APPROVED" ? (s.viewsCount / 1000) * Number(s.campaign.cpmRate ?? 0) + Number(s.campaign.payPerApproved ?? 0) : null;
                const min = s.campaign.minViewsPerVideo ?? 0;
                return (
                  <li key={s.id} className="min-w-0">
                    <a
                      href={s.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex aspect-[4/5] flex-col justify-between rounded-[18px] bg-panel p-4 ring-1 ring-line transition-[box-shadow,background-color] hover:bg-panel-2 hover:ring-line-2"
                      aria-label={`Open clip ${s.shortId}`}
                    >
                      <span className="flex items-center justify-between gap-2 text-mute">
                        <PlatformGlyph platform={s.platform} />
                        <ArrowUpRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                      </span>
                      <span>
                        <span className="display block text-[clamp(1.9rem,2.8vw,2.5rem)] leading-none tabular-nums text-bone">{compact(s.viewsCount)}</span>
                        <span className="mt-1.5 block text-[0.85rem] text-mute">views</span>
                      </span>
                      <span className="flex items-center justify-between gap-2 border-t border-line pt-3 text-[0.85rem]">
                        <span className="inline-flex items-center gap-1.5 text-mute">
                          <span className={`h-2 w-2 rounded-full ${st.dot}`} aria-hidden />
                          {st.label}
                          <NewSince seenKey="clips" at={s.reviewedAt} label="Updated" />
                        </span>
                        {est != null && <span className="tabular-nums text-bone">{money(est, s.campaign.currency, { cents: est < 100 })}</span>}
                      </span>
                    </a>
                    <Link href={`/app/campaigns/${s.campaign.id}/submit`} className="mt-2.5 block truncate text-[0.9375rem] font-medium text-bone hover:text-signal">
                      {s.campaign.name}
                    </Link>
                    <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="block truncate text-[0.8rem] text-dim hover:text-mute">
                      {host(s.originalUrl)}
                    </a>
                    <p className="text-[0.8rem] text-dim">
                      Sent {shortDate(s.createdAt)}
                      {min > 0 && s.status !== "REJECTED" && s.viewsCount < min ? `, ${compact(min - s.viewsCount)} to minimum` : ""}
                    </p>
                    {s.uncountedViews > 0 && <p className="text-[0.8rem] text-dim">{compact(s.uncountedViews)} more views after the campaign stopped, not paid</p>}
                    {s.status === "REJECTED" && s.reviewNote && <p className="mt-1 text-[0.8rem] leading-snug text-[#ff9a80]">{s.reviewNote}</p>}
                    {analyticsOf.has(s.id) && (
                      <Link href={href(1, "APPROVED") + "#analytics"} className={`mt-1 block text-[0.8rem] hover:underline ${analyticsOf.get(s.id)!.tone}`}>
                        {analyticsOf.get(s.id)!.text}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-[20px] border border-dashed border-line-2 px-6 py-16 text-center">
              <p className="text-bone">{status === "ALL" ? "No clips yet" : "No clips with this status"}</p>
              <p className="mt-1 text-[0.9375rem] text-mute">{status === "ALL" ? "Post a clip on one of your accounts, then paste the link in the form." : "Try another filter."}</p>
            </div>
          )}
          <Pager page={data.page} pages={data.pages} href={(p) => href(p)} />
        </div>
        <div className="xl:col-span-4 2xl:col-span-3">
          <div className="xl:sticky xl:top-[88px]">
            <Panel title="Submit a clip">
              {!viewer.canClip ? (
                <p className="text-mute">Join the Discord server first.</p>
              ) : live.length ? (
                <SubmitClipForm targets={live} />
              ) : (
                <p className="text-mute">
                  You can submit to live campaigns you&apos;ve joined.{" "}
                  <Link href="/app/discover" className="text-bone underline underline-offset-4">
                    Find one to join
                  </Link>
                </p>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
