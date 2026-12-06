import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminCampaigns } from "@/lib/server/admin";
import { campaignStatusAction } from "@/app/actions/admin";
import { PageTitle, Empty } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { Meter } from "@/components/earn/Meter";
import { PlatformRow, StatusPill } from "@/components/earn/bits";
import { rateLine } from "@/components/earn/CampaignCard";
import { compact, money, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Campaigns" };

export default async function AdminCampaigns() {
  await requireAdmin();
  const list = await adminCampaigns();
  return (
    <>
      <PageTitle
        title="Campaigns"
        sub="Create and run campaigns. Live campaigns appear on the clipper board straight away. Open a campaign or press Edit to change its rate, view rules, limits and clips."
        action={
          <Link href="/admin/campaigns/new" className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
            New campaign
          </Link>
        }
      />
      {list.length ? (
        <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
          <table className="dtable">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Status</th>
                <th>Rate</th>
                <th className="min-w-[180px]">Budget</th>
                <th className="text-right">Clips</th>
                <th className="text-right">Clippers</th>
                <th className="text-right">Views</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/campaigns/${c.id}`} className="font-medium text-bone hover:text-signal">
                      {c.name}
                    </Link>
                    <span className="label mt-0.5 flex items-center gap-2 text-dim">
                      {c.brandName ?? "No brand"} <PlatformRow platforms={c.platforms} />
                    </span>
                  </td>
                  <td>
                    <StatusPill status={c.status} />
                  </td>
                  <td className="whitespace-nowrap">
                    {rateLine(c).big} <span className="label text-dim">{c.cpm ? "/1k" : ""}</span>
                  </td>
                  <td>
                    <Meter value={c.stats.progress} ticks={30} height={12} />
                    <span className="label mt-1 block text-dim">
                      {c.budget ? `${money(c.stats.spent, c.currency)} of ${money(c.budget, c.currency)}` : `${money(c.stats.spent, c.currency)} earned, no cap`}
                    </span>
                  </td>
                  <td className="text-right tabular-nums">
                    <Link href={`/admin/clips?campaign=${c.id}`} className="hover:text-signal">
                      {whole(c.stats.submissions)}
                    </Link>
                  </td>
                  <td className="text-right tabular-nums">{whole(c.stats.clippers)}</td>
                  <td className="text-right tabular-nums">{compact(c.stats.approvedViews)}</td>
                  <td className="whitespace-nowrap text-right">
                    <span className="inline-flex gap-1.5">
                      <Link href={`/admin/campaigns/${c.id}`} className="inline-flex h-8 items-center rounded-full bg-bone px-3 text-[0.8125rem] font-medium text-ink hover:bg-white">
                        Edit
                      </Link>
                      {c.status === "ACTIVE" && <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "PAUSED" }}>Pause</ActionButton>}
                      {(c.status === "PAUSED" || c.status === "DRAFT") && <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "ACTIVE" }}>Go live</ActionButton>}
                      {(c.status === "ACTIVE" || c.status === "PAUSED") && (
                        <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "CLOSED" }} variant="danger" confirm={`End "${c.name}"? It stops taking clips.`}>
                          End
                        </ActionButton>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No campaigns yet">Create the first one and it will appear on the clipper board when it goes live.</Empty>
      )}
    </>
  );
}
