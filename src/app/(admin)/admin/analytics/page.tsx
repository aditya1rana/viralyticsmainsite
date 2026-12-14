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
      <PageTitle
        title="Clip analytics"
        sub="Screenshots and screen recordings clippers uploaded for their approved clips. A clipper's earnings in a campaign are paid once all their clips' analytics are approved."
      />

      {campaigns.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <Link
            href={qs("/admin/analytics", { status: sp.status })}
            className={`inline-flex h-9 items-center rounded-full border px-4 text-[0.875rem] ${!sp.campaign ? "border-bone/40 text-bone" : "border-line text-mute hover:text-bone"}`}
          >
            All campaigns
          </Link>
          {campaigns.map((c) => (
            <Link
              key={c.id}
              href={qs("/admin/analytics", { status: sp.status, campaign: c.id })}
              className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[0.875rem] ${sp.campaign === c.id ? "border-bone/40 text-bone" : "border-line text-mute hover:text-bone"}`}
            >
              {c.name}
              <span className="tabular-nums text-dim">
                {whole(c.approved)}/{whole(c.approvedClips)} done{c.pending ? `, ${whole(c.pending)} to review` : ""}
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="mb-4">
        <Tabs base="/admin/analytics" param="status" value={data.status} options={STATUSES} query={query} />
      </div>

      {data.rows.length ? (
        <ul className="space-y-4">
          {data.rows.map((r) => {
            const s = r.submission;
            const who = s.user.globalName || s.user.username;
            return (
              <li key={r.id} className="rounded-[18px] border border-line bg-panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-bone">
                      <Link href={`/admin/users/${s.user.id}`} className="hover:text-signal">
                        {who}
                      </Link>
                      <span className="text-dim">in</span>
                      <Link href={`/admin/campaigns/${s.campaign.id}`} className="hover:text-signal">
                        {s.campaign.name}
                      </Link>
                      <StatusPill status={r.status} />
                    </p>
                    <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="mt-1 flex min-w-0 items-center gap-1.5 text-[0.9rem] text-mute hover:text-bone">
                      <PlatformGlyph platform={s.platform as PlatformKey} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{s.originalUrl.replace(/^https?:\/\/(www\.)?/, "")}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </a>
                    <p className="mt-1 text-[0.8rem] text-dim">
                      Clip {s.shortId}, {compact(s.viewsCount)} views{s.uncountedViews > 0 ? ` that pay (${compact(s.viewsCount + s.uncountedViews)} now)` : ""}, {compact(s.likesCount)} likes{s.creatorHandle ? `, @${s.creatorHandle}` : ""}. Uploaded {ago(r.updatedAt)}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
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
                {r.note && <p className="mt-3 text-[0.9rem] text-mute">From the clipper: {r.note}</p>}
                {r.reviewNote && <p className="mt-2 text-[0.9rem] text-mute">Team note: {r.reviewNote}</p>}
                <div className="mt-4">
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
