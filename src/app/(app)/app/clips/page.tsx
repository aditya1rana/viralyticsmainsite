import Link from "next/link";
import { CircleCheck, CircleX, Clock3, ExternalLink } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { mySubmissions, submittableCampaigns } from "@/lib/server/clipper";
import { PageTitle, Panel, Pager } from "@/components/app/Shell";
import { SubmitClipForm } from "@/components/app/CampaignForms";
import { MemberNotice } from "@/components/app/MemberNotice";
import { ClipThumb } from "@/components/app/ClipThumb";
import { PlatformGlyph } from "@/components/earn/bits";
import { compact, money, shortDate } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "My clips" };

const TABS = [
  ["ALL", "All"],
  ["PENDING", "In review"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Rejected"],
] as const;

// Solid chips: they sit on top of thumbnails, where tinted ones disappear. Icon and word carry the state.
const STATUS = {
  APPROVED: { label: "Approved", icon: CircleCheck, cls: "bg-go text-ink" },
  PENDING: { label: "In review", icon: Clock3, cls: "bg-flare text-ink" },
  FLAGGED: { label: "In review", icon: Clock3, cls: "bg-flare text-ink" },
  REJECTED: { label: "Rejected", icon: CircleX, cls: "bg-[#ff7a5c] text-ink" },
} as const;

const host = (url: string) => url.replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\/$/, "");

export default async function ClipsPage({ searchParams }: PageProps<"/app/clips">) {
  const viewer = await requireViewer("/app/clips");
  const sp = (await searchParams) as { status?: string; page?: string };
  const status = TABS.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [data, live] = await Promise.all([mySubmissions(viewer.id, { status, page: Number(sp.page) || 1 }), submittableCampaigns(viewer.id)]);
  const href = (p: number, s = status) => {
    const q = new URLSearchParams({ ...(s !== "ALL" ? { status: s } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString();
    return q ? `/app/clips?${q}` : "/app/clips";
  };

  return (
    <>
      {!viewer.isMember && <MemberNotice next="/app/clips" />}
      <PageTitle title="My clips" sub="Every clip you've sent, with its views, review status and what it's earned." />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8 2xl:col-span-9">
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
                const Icon = st.icon;
                const est = s.status === "APPROVED" ? (s.viewsCount / 1000) * Number(s.campaign.cpmRate ?? 0) + Number(s.campaign.payPerApproved ?? 0) : null;
                const min = s.campaign.minViewsPerVideo ?? 0;
                return (
                  <li key={s.id} className="min-w-0">
                    <a
                      href={s.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative block aspect-[9/16] overflow-hidden rounded-[18px] bg-panel-2 ring-1 ring-line transition-shadow hover:ring-bone/25"
                      aria-label={`Open clip ${s.shortId}`}
                    >
                      <ClipThumb src={s.thumbnailUrl} />
                      <span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(8,8,10,.55),transparent_28%,transparent_52%,rgba(8,8,10,.92))]" />
                      <span className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-ink/60 text-bone backdrop-blur-md">
                          <PlatformGlyph platform={s.platform} />
                        </span>
                        <span className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[0.8rem] font-medium ${st.cls}`}>
                          <Icon className="h-3.5 w-3.5" aria-hidden />
                          {st.label}
                        </span>
                      </span>
                      <span className="absolute inset-x-3.5 bottom-3.5">
                        <span className="display block text-[clamp(1.7rem,2.6vw,2.3rem)] leading-none text-bone">{compact(s.viewsCount)}</span>
                        <span className="mt-1 flex items-center justify-between gap-2 text-[0.85rem] text-bone/70">
                          views
                          {est != null && <span className="font-medium tabular-nums text-go">{money(est, s.campaign.currency, { cents: est < 100 })}</span>}
                        </span>
                      </span>
                      <ExternalLink className="absolute right-3.5 top-14 h-4 w-4 text-bone opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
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
                    {s.status === "REJECTED" && s.reviewNote && <p className="mt-1 text-[0.8rem] leading-snug text-[#ff9a80]">{s.reviewNote}</p>}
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
              {!viewer.isMember ? (
                <p className="text-mute">Join the Discord server first.</p>
              ) : live.length ? (
                <SubmitClipForm campaigns={live.map((c) => ({ id: c.id, name: c.name }))} />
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
