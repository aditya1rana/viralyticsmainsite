import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { mySubmissions, submittableCampaigns } from "@/lib/server/clipper";
import { PageTitle, Panel, Pager } from "@/components/app/Shell";
import { SubmitClipForm } from "@/components/app/CampaignForms";
import { MemberNotice } from "@/components/app/MemberNotice";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { compact, money, shortDate } from "@/lib/format";

export const metadata = { title: "My clips" };

const TABS = [
  ["ALL", "All"],
  ["PENDING", "Pending"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Rejected"],
] as const;

export default async function ClipsPage({ searchParams }: PageProps<"/app/clips">) {
  const viewer = await requireViewer("/app/clips");
  const sp = (await searchParams) as { status?: string; page?: string };
  const status = TABS.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [data, live] = await Promise.all([mySubmissions(viewer.id, { status, page: Number(sp.page) || 1 }), submittableCampaigns()]);
  const href = (p: number, s = status) => `/app/clips?${new URLSearchParams({ ...(s !== "ALL" ? { status: s } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      {!viewer.isMember && <MemberNotice next="/app/clips" />}
      <PageTitle title="My clips" sub="Everything you've submitted, with its review status and tracked views." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter clips">
            {TABS.map(([k, label]) => (
              <Link
                key={k}
                href={href(1, k)}
                role="tab"
                aria-selected={status === k}
                className={`inline-flex h-9 items-center rounded-full px-4 text-[0.9rem] transition-colors ${status === k ? "bg-bone text-ink" : "border border-line-2 text-mute hover:text-bone"}`}
              >
                {label}
              </Link>
            ))}
            <span className="label ml-auto self-center text-dim">{data.total} total</span>
          </div>
          <Panel pad={false}>
            {data.rows.length ? (
              <div className="overflow-x-auto">
                <table className="dtable">
                  <thead>
                    <tr>
                      <th>Clip</th>
                      <th>Campaign</th>
                      <th>Status</th>
                      <th className="text-right">Views</th>
                      <th className="text-right">Estimated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((s) => {
                      const est = s.status === "APPROVED" ? (s.viewsCount / 1000) * Number(s.campaign.cpmRate ?? 0) + Number(s.campaign.payPerApproved ?? 0) : null;
                      return (
                        <tr key={s.id}>
                          <td>
                            <a href={s.originalUrl} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2.5 text-bone">
                              <PlatformGlyph platform={s.platform} />
                              <span className="mono text-[0.8rem] text-mute group-hover:text-bone">#{s.shortId}</span>
                              <ExternalLink className="h-3.5 w-3.5 text-dim group-hover:text-bone" aria-hidden />
                            </a>
                            <span className="label mt-0.5 block text-dim">{shortDate(s.createdAt)}</span>
                          </td>
                          <td className="max-w-[14rem] truncate">{s.campaign.name}</td>
                          <td>
                            <StatusPill status={s.status} />
                            {s.status === "REJECTED" && s.reviewNote && <span className="label mt-1 block max-w-[16rem] text-[#ff9a80]">{s.reviewNote}</span>}
                          </td>
                          <td className="text-right tabular-nums">{compact(s.viewsCount)}</td>
                          <td className="text-right tabular-nums text-bone">{est != null ? money(est, s.campaign.currency, { cents: est < 100 }) : "–"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-12 text-center text-mute">{status === "ALL" ? "You haven't submitted any clips yet." : "Nothing here."}</p>
            )}
          </Panel>
          <Pager page={data.page} pages={data.pages} href={(p) => href(p)} />
        </div>
        <div className="xl:col-span-4">
          <Panel title="Submit a clip">
            {!viewer.isMember ? (
              <p className="text-mute">Join the Discord server first.</p>
            ) : live.length ? (
              <SubmitClipForm campaigns={live.map((c) => ({ id: c.id, name: c.name }))} />
            ) : (
              <p className="text-mute">No campaigns are live right now.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
