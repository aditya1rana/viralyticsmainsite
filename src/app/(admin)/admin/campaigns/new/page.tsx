import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { PageTitle } from "@/components/app/Shell";
import { CampaignForm } from "@/components/admin/CampaignForm";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "New campaign" };

export default async function NewCampaign() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/campaigns" className="mb-4 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Campaigns
      </Link>
      <PageTitle title="New campaign" sub="Save it as a draft first if you want to check the page before it goes live. Discord roles and channels are still set up with the bot." />
      <CampaignForm />
    </>
  );
}
