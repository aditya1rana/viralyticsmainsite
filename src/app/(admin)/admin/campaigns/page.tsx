import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { adminCampaigns } from "@/lib/server/admin";
import { campaignStatusAction } from "@/app/actions/admin";
import { PageTitle, Empty } from "@/components/app/Shell";
import { primaryButton } from "@/components/app/Cards";
import { ActionButton } from "@/components/admin/ActionButton";
import { AdminCampaignCard } from "@/components/admin/AdminCampaignCard";
import { count } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Campaigns" };

const LINK = "inline-flex h-9 items-center rounded-full px-4 text-[0.9rem] transition-colors pointer-coarse:h-11 max-sm:px-3";

export default async function AdminCampaigns() {
  await requireAdmin();
  const list = await adminCampaigns();
  const live = list.filter((c) => c.onBoard).length;
  return (
    <>
      <PageTitle
        title="Campaigns"
        sub={`Create and run campaigns. Live campaigns appear on the clipper board straight away. Open a campaign or press Edit to change its rate, view rules, limits and clips.${list.length ? ` ${count(list.length, "campaign", "campaigns")}, ${live} live on the board now.` : ""}`}
        action={
          <Link href="/admin/campaigns/new" className={primaryButton}>
            New campaign
          </Link>
        }
      />
      {list.length ? (
        <ul data-dm className="dm-list grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 sm:gap-y-14 xl:grid-cols-3">
          {list.map((c) => (
            <AdminCampaignCard
              key={c.id}
              c={c}
              href={`/admin/campaigns/${c.id}`}
              footer={
                <>
                  <Link href={`/admin/campaigns/${c.id}/edit`} className={`${LINK} bg-bone font-medium text-ink hover:bg-white`}>
                    Edit
                  </Link>
                  <Link href={`/admin/clips?campaign=${c.id}`} className={`${LINK} border border-line-2 text-bone hover:border-bone/40`}>
                    Clips
                  </Link>
                  <Link href={`/admin/campaigns/${c.id}/people`} className={`${LINK} border border-line-2 text-bone hover:border-bone/40`}>
                    People
                  </Link>
                  {/* Kept together, so when the row is too narrow both move to the next one. */}
                  <span className="flex grow justify-end gap-2 max-[389px]:basis-full max-[389px]:justify-start">
                    {c.status === "ACTIVE" && <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "PAUSED" }}>Pause</ActionButton>}
                    {(c.status === "PAUSED" || c.status === "DRAFT") && <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "ACTIVE" }}>Go live</ActionButton>}
                    {(c.status === "ACTIVE" || c.status === "PAUSED") && (
                      <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "CLOSED" }} variant="danger" confirm={`End "${c.name}"? It stops taking clips.`}>
                        End
                      </ActionButton>
                    )}
                  </span>
                </>
              }
            />
          ))}
        </ul>
      ) : (
        <Empty title="No campaigns yet">Make the first one. It shows on the clipper board when it goes live.</Empty>
      )}
    </>
  );
}
