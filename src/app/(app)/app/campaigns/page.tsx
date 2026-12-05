import Link from "next/link";
import { requireViewer } from "@/lib/server/auth";
import { myCampaigns } from "@/lib/server/clipper";
import { PageTitle, Empty } from "@/components/app/Shell";
import { CampaignCard } from "@/components/earn/CampaignCard";
import { Pill } from "@/components/earn/bits";

export const metadata = { title: "My campaigns" };

export default async function MyCampaignsPage() {
  const viewer = await requireViewer("/app/campaigns");
  const list = await myCampaigns(viewer.id);
  return (
    <>
      <PageTitle
        title="My campaigns"
        sub="Campaigns you've joined or submitted clips to."
        action={
          <Link href="/earn#campaigns" className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
            Find campaigns
          </Link>
        }
      />
      {list.length ? (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((c) => (
            <li key={c.id} className="relative">
              <CampaignCard c={c} />
              <div className="pointer-events-none absolute right-5 top-[64px] flex gap-1.5 sm:right-6">
                {c.joined === "PENDING" && <Pill tone="warn">In review</Pill>}
                {c.myClips > 0 && <Pill>{c.myClips} of your clips</Pill>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="You haven't joined a campaign yet">Browse the live campaigns, read a brief and join one to start earning.</Empty>
      )}
    </>
  );
}
