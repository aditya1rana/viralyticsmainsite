import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { adminCampaign } from "@/lib/server/admin";
import { PageTitle, Stat } from "@/components/app/Shell";
import { CampaignForm } from "@/components/admin/CampaignForm";
import { compact, money, whole } from "@/lib/format";

export const metadata = { title: "Edit campaign" };

const local = (d: Date | null) => (d ? d.toISOString().slice(0, 16) : null);

export default async function EditCampaign({ params, searchParams }: PageProps<"/admin/campaigns/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = (await searchParams) as { created?: string };
  const c = await adminCampaign(id);
  if (!c) notFound();
  return (
    <>
      <Link href="/admin/campaigns" className="mb-4 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Campaigns
      </Link>
      <PageTitle
        title={c.name}
        sub={sp.created ? "Campaign created. Set it live when it's ready." : undefined}
        action={
          <div className="flex gap-2">
            <Link href={`/admin/clips?campaign=${c.id}`} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
              Clips
            </Link>
            {c.status !== "DRAFT" && (
              <Link href={`/earn/${c.id}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
                Public page <ExternalLink className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </div>
        }
      />
      <div className="mb-10 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Earned so far" value={money(c.stats.spent, c.currency)} hint={c.budget ? `of ${money(c.budget, c.currency)}` : "No budget cap"} />
        <Stat label="Approved views" value={compact(c.stats.approvedViews)} />
        <Stat label="Clips" value={whole(c.stats.submissions)} hint={`${whole(c.stats.approvedClips)} approved`} />
        <Stat label="Clippers" value={whole(c.stats.clippers)} />
      </div>
      <CampaignForm
        initial={{
          id: c.id,
          name: c.name,
          brandName: c.brandName,
          description: c.description,
          status: c.status,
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
          startsAt: local(c.startsAt),
          endsAt: local(c.endsAt),
        }}
      />
    </>
  );
}
