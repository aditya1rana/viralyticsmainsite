import Link from "next/link";
import { Check } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { overview, submittableCampaigns } from "@/lib/server/clipper";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { MemberNotice } from "@/components/app/MemberNotice";
import { SubmitClipForm } from "@/components/app/CampaignForms";
import { compact, money, whole } from "@/lib/format";

export default async function AppHome() {
  const viewer = await requireViewer("/app");
  const [o, live] = await Promise.all([overview(viewer.id), submittableCampaigns()]);

  const steps = [
    { done: o.verifiedAccounts > 0, t: "Connect an account", d: "Prove a page is yours with a bio code.", href: "/app/accounts" },
    { done: o.earnings.length > 0 || o.submissions > 0, t: "Pick a campaign", d: "Read the brief and join.", href: "/earn#campaigns" },
    { done: o.submissions > 0, t: "Submit your first clip", d: "Paste the link after you post.", href: "/app/clips" },
  ];
  const started = steps.every((s) => s.done);

  return (
    <>
      {!viewer.isMember && <MemberNotice />}
      <PageTitle title={`Hey, ${viewer.name.split(" ")[0]}`} sub="Your clips, views and earnings across every campaign." />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Estimated earnings" value={money(o.estimated)} hint="Approved views x campaign rate" />
        <Stat label="Paid out" value={money(o.paid)} hint={o.owed > 0 ? `${money(o.owed)} on the way` : "Nothing pending"} />
        <Stat label="Approved views" value={compact(o.approvedViews)} hint={`${whole(o.approved)} approved clips`} />
        <Stat label="Waiting for review" value={whole(o.pending)} hint={o.rejected ? `${o.rejected} rejected` : "No rejections"} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          {!started && (
            <Panel title="Get set up">
              <ol className="space-y-1">
                {steps.map((s, i) => (
                  <li key={s.t}>
                    <Link href={s.href} className="flex items-center gap-4 rounded-xl p-2.5 transition-colors hover:bg-bone/[0.03]">
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border ${s.done ? "border-go bg-go/10 text-go" : "border-line-2 text-mute"}`}>
                        {s.done ? <Check className="h-4 w-4" aria-label="Done" /> : i + 1}
                      </span>
                      <span>
                        <span className={`block ${s.done ? "text-mute line-through" : "text-bone"}`}>{s.t}</span>
                        <span className="label block text-dim">{s.d}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
          <Panel title="Earnings by campaign" pad={false}>
            {o.earnings.length ? (
              <div className="overflow-x-auto">
                <table className="dtable">
                  <thead>
                    <tr>
                      <th>Campaign</th>
                      <th className="text-right">Approved clips</th>
                      <th className="text-right">Views</th>
                      <th className="text-right">Estimated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.earnings.map((e) => (
                      <tr key={e.campaignId}>
                        <td>
                          <Link href={`/earn/${e.campaignId}`} className="text-bone hover:text-signal">
                            {e.campaign}
                          </Link>
                        </td>
                        <td className="text-right tabular-nums">{e.clips}</td>
                        <td className="text-right tabular-nums">{compact(e.views)}</td>
                        <td className="text-right tabular-nums text-bone">{money(e.estimated, e.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-10 text-center text-mute">Approved clips will show their earnings here.</p>
            )}
          </Panel>
        </div>
        <div className="xl:col-span-5">
          <Panel title="Submit a clip">
            {live.length ? (
              viewer.isMember ? (
                <SubmitClipForm campaigns={live.map((c) => ({ id: c.id, name: c.name }))} />
              ) : (
                <p className="text-mute">Join the Discord server first, then you can submit clips here.</p>
              )
            ) : (
              <p className="text-mute">No campaigns are live right now. New ones are announced in the Discord.</p>
            )}
          </Panel>
          <p className="label mt-3 px-1 text-dim">Estimates use each campaign&apos;s rate. Final amounts can be lower if a campaign&apos;s budget runs out, and payouts are confirmed by the team.</p>
        </div>
      </div>
    </>
  );
}
