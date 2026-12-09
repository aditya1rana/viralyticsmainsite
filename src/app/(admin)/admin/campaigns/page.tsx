import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminCampaigns } from "@/lib/server/admin";
import { campaignStatusAction } from "@/app/actions/admin";
import { PageTitle, Empty } from "@/components/app/Shell";
import { ActionButton } from "@/components/admin/ActionButton";
import { AdminCampaignCard } from "@/components/admin/AdminCampaignCard";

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
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => (
            <AdminCampaignCard
              key={c.id}
              c={c}
              href={`/admin/campaigns/${c.id}`}
              footer={
                <>
                  <Link href={`/admin/campaigns/${c.id}/edit`} className="inline-flex h-8 items-center rounded-full bg-bone px-3 text-[0.8125rem] font-medium text-ink hover:bg-white">
                    Edit
                  </Link>
                  <Link href={`/admin/clips?campaign=${c.id}`} className="inline-flex h-8 items-center rounded-full border border-line-2 px-3 text-[0.8125rem] text-bone hover:border-bone/40">
                    Clips
                  </Link>
                  <span className="flex-1" />
                  {c.status === "ACTIVE" && <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "PAUSED" }}>Pause</ActionButton>}
                  {(c.status === "PAUSED" || c.status === "DRAFT") && <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "ACTIVE" }}>Go live</ActionButton>}
                  {(c.status === "ACTIVE" || c.status === "PAUSED") && (
                    <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "CLOSED" }} variant="danger" confirm={`End "${c.name}"? It stops taking clips.`}>
                      End
                    </ActionButton>
                  )}
                </>
              }
            />
          ))}
        </ul>
      ) : (
        <Empty title="No campaigns yet">Create the first one and it will appear on the clipper board when it goes live.</Empty>
      )}
    </>
  );
}
