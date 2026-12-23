import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { analyticsCampaigns, analyticsReports } from "@/lib/server/clipAnalytics";
import { reviewAnalyticsAction } from "@/app/actions/admin";
import { Empty, PageTitle, Pager } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { RejectWithReason } from "@/components/admin/RejectWithReason";
import { Tabs, qs } from "@/components/admin/Filters";
import { AnalyticsFiles } from "@/components/analytics/AnalyticsFiles";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { ago, compact, whole } from "@/lib/format";
import type { PlatformKey } from "@/lib/platforms";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Clip analytics" };

const STATUSES = [
  ["PENDING", "To review"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Sent back"],
  ["ALL", "All"],
] as const;

export default async function AnalyticsReview({ searchParams }: PageProps<"/admin/analytics">) {
  await requireAdmin();
  const sp = (await searchParams) as { status?: string; campaign?: string; page?: string };
  const [data, campaigns] = await Promise.all([
    analyticsReports({ status: sp.status ?? "PENDING", campaign: sp.campaign, page: Number(sp.page) || 1 }),
    analyticsCampaigns(),
  ]);
  const query = { status: sp.status, campaign: sp.campaign };

  return (
    <>
      <PageTitle title="Clip analytics" sub="Screenshots and screen recordings clippers uploaded for their approved clips. A clipper's earnings in a campaign are paid once all their clips' analytics are approved." />

      {campaigns.length > 0 && (
        <ul data-dm className="dm-list mb-12 grid gap-x-10 sm:grid-cols-2 xl:grid-cols-3" aria-label="Campaigns collecting analytics">
          <li className="border-t border-line">
            <Link href={qs("/admin/analytics", { status: sp.status })} aria-current={sp.campaign ? undefined : "true"} className="group block py-4">
              <span className={`block transition-colors group-hover:text-signal ${sp.campaign ? "text-bone" : "text-signal"}`}>All campaigns</span>
              <span className="mt-2 block text-[0.9rem] text-mute">
                {whole(campaigns.reduce((n, c) => n + c.approved, 0))} of {whole(campaigns.reduce((n, c) => n + c.approvedClips, 0))} clips done, {whole(campaigns.reduce((n, c) => n + c.pending, 0))} to review
              </span>
            </Link>
          </li>
          {campaigns.map((c, i) => {
            const on = sp.campaign === c.id;
            return (
              <li key={c.id} className="border-t border-line">
                <Link
                  href={qs("/admin/analytics", { status: sp.status, campaign: on ? undefined : c.id })}
                  aria-current={on ? "true" : undefined}
                  className="group block py-4"
                >
                  <span className="flex items-baseline justify-between gap-4">
                    <span className={`truncate transition-colors group-hover:text-signal ${on ? "text-signal" : "text-bone"}`}>{c.name}</span>
                    {c.pending > 0 && <span className="shrink-0 text-[0.9rem] text-signal">{whole(c.pending)} to review</span>}
                  </span>
                  <span className="mt-2.5 block h-1 bg-bone/[0.07]" aria-hidden>
                    <span className="dm-x block h-full bg-signal" style={{ width: `${c.approvedClips ? (c.approved / c.approvedClips) * 100 : 0}%`, "--i": i } as React.CSSProperties} />
                  </span>
                  <span className="mt-2 block text-[0.9rem] text-mute">
                    {whole(c.approved)} of {whole(c.approvedClips)} clips done{on ? ". Showing only this one, tap to show all" : ""}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Tabs base="/admin/analytics" param="status" value={data.status} options={STATUSES} query={query} label="Filter analytics" />

      {data.rows.length ? (
        <ul data-dm className="dm-list">
          {data.rows.map((r) => {
            const s = r.submission;
            const who = s.user.globalName || s.user.username;
            return (
              <li key={r.id} className="border-b border-line py-8 last:border-b-0">
                <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <Link href={`/admin/users/${s.user.id}`} className="hit text-[1.0938rem] font-medium text-bone transition-colors hover:text-signal">
                        {who}
                      </Link>
                      <StatusPill status={r.status} />
                    </p>
                    <p className="mt-1.5 text-[0.9375rem] text-mute">
                      <Link href={`/admin/campaigns/${s.campaign.id}`} className="hit transition-colors hover:text-bone">
                        {s.campaign.name}
                      </Link>
                      , clip {s.shortId}, uploaded {ago(r.updatedAt)}
                    </p>
                    <p className="mt-1 text-[0.9375rem] text-mute">
                      {compact(s.viewsCount)} views{s.uncountedViews > 0 ? ` that pay (${compact(s.viewsCount + s.uncountedViews)} now)` : ""}, {compact(s.likesCount)} likes
                    </p>
                    <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="mt-2 flex min-h-9 min-w-0 items-center gap-2 text-[0.9375rem] text-bone transition-colors hover:text-signal">
                      <PlatformGlyph platform={s.platform as PlatformKey} className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 break-all">
                        {s.creatorHandle ? `@${s.creatorHandle}, ` : ""}
                        {s.originalUrl.replace(/^https?:\/\/(www\.)?/, "").split("?")[0]}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {r.status !== "APPROVED" && (
                      <ActionButton action={reviewAnalyticsAction} fields={{ id: r.id, decision: "APPROVED" }} variant="primary">
                        Approve
                      </ActionButton>
                    )}
                    {r.status !== "APPROVED" && <RejectWithReason action={reviewAnalyticsAction} fields={{ id: r.id, decision: "APPROVED" }} tone="go" label="Approve with a note" placeholder="A note for the clipper" />}
                    {r.status !== "REJECTED" && (
                      <RejectWithReason action={reviewAnalyticsAction} fields={{ id: r.id, decision: "REJECTED" }} label="Send back" placeholder="What's missing or wrong. The clipper sees this and can upload again" />
                    )}
                  </div>
                </div>
                {(r.note || r.reviewNote) && (
                  <div className="mt-4 space-y-1.5 border-l-2 border-line-2 pl-4 text-[0.9375rem] text-mute">
                    {r.note && <p>From the clipper: {r.note}</p>}
                    {r.reviewNote && <p>Team note: {r.reviewNote}</p>}
                  </div>
                )}
                <div className="mt-5">
                  <AnalyticsFiles files={r.viewFiles} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title={data.status === "PENDING" ? "Nothing to review" : "No analytics here"}>
          {campaigns.length
            ? "Uploads show here as clippers send them."
            : "No campaign is asking for analytics. Open a campaign and choose Collect analytics, or pick Collecting analytics as its status."}
        </Empty>
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/analytics", { ...query, page: p })} />
    </>
  );
}
