import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { adminCampaign } from "@/lib/server/admin";
import { PageTitle } from "@/components/app/Shell";
import { ghostButton } from "@/components/app/Cards";
import { CampaignForm } from "@/components/admin/CampaignForm";
import { CampaignPhotoForm } from "@/components/admin/CampaignPhotoForm";
import { photosEnabled } from "@/lib/server/campaignImages";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Edit campaign" };

export default async function EditCampaign({ params, searchParams }: PageProps<"/admin/campaigns/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const sp = (await searchParams) as { created?: string };
  const c = await adminCampaign(id);
  if (!c) notFound();
  return (
    <>
      <PageTitle
        title={sp.created ? c.name : `Edit ${c.name}`}
        back={{ href: `/admin/campaigns/${c.id}`, label: c.name }}
        sub={sp.created ? "Campaign created. Check the details, then set it live when it's ready." : "Changes apply straight away, on the site and in the bot."}
        action={
          <>
            <Link href={`/admin/clips?campaign=${c.id}`} className={ghostButton}>
              Clips
            </Link>
            {c.status !== "DRAFT" && (
              <Link href={`/earn/${c.id}`} className={ghostButton}>
                Public page <ExternalLink className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </>
        }
      />
      <CampaignPhotoForm id={c.id} name={c.brandName || c.name} imageUrl={c.imageUrl} enabled={photosEnabled()} />
      <CampaignForm
        initial={{
          id: c.id,
          name: c.name,
          brandName: c.brandName,
          description: c.description,
          status: c.status,
          analyticsRequired: c.analyticsRequired,
          platforms: c.platforms,
          hashtags: c.hashtags,
          guidelines: c.guidelines,
          instructions: c.instructions,
          rules: c.rules,
          internalNotes: c.internalNotes,
          budget: c.budget,
          cpm: c.cpm,
          payPerApproved: c.payPerApproved,
          currency: c.currency,
          viewsGoal: c.viewsGoal,
          maxSubmissionsPerUser: c.maxSubmissionsPerUser,
          maxTotalSubmissions: c.maxTotalSubmissions,
          requireAccounts: c.requireAccounts,
          applicationMode: c.applicationMode,
          maxAccountsPerCreator: c.maxAccountsPerCreator,
          minAccountFollowers: c.minAccountFollowers,
          allowedNiches: c.allowedNiches,
          allowedAudiences: c.allowedAudiences,
          minViewsPerVideo: c.minViewsPerVideo,
          maxViewsPerVideo: c.maxViewsPerVideo,
          minViewsPerCreator: c.minViewsPerCreator,
          maxViewsPerCreator: c.maxViewsPerCreator,
          minViewsPerCampaign: c.minViewsPerCampaign,
          maxViewsPerCampaign: c.maxViewsPerCampaign,
          discord: c.discord,
          startsAt: c.startsAt?.toISOString() ?? null,
          endsAt: c.endsAt?.toISOString() ?? null,
        }}
      />
    </>
  );
}
