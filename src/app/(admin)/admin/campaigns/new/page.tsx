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
      <PageTitle title="New campaign" back={{ href: "/admin/campaigns", label: "Campaigns" }} sub="Save it as a draft first if you want to check the page before it goes live. Discord roles and channels are still set up with the bot." />
      <CampaignForm />
    </>
  );
}
