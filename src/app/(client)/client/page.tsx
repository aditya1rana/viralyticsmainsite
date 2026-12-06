import type { Metadata } from "next";
import Link from "next/link";
import { clientCampaignList, requireClient } from "@/lib/server/clients";
import { StatusPill } from "@/components/earn/bits";
import { compact, shortDate, whole } from "@/lib/format";

// Per-client page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata: Metadata = { title: "Campaigns" };

export default async function ClientHome() {
  const client = await requireClient();
  const campaigns = await clientCampaignList(client.campaignIds);
  return (
    <>
      <h1 className="display text-[clamp(2rem,4vw,3rem)] text-bone">Hi, {client.name}</h1>
      <p className="mt-2 text-mute">Your campaigns with Viralytics. Numbers update as the team tracks new views.</p>
      {campaigns.length ? (
        <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((c) => (
            <li key={c.id}>
              <Link href={`/client/campaigns/${c.id}`} className="flex h-full flex-col rounded-[22px] bg-panel p-6 ring-1 ring-line transition-shadow hover:ring-line-2">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-[1.15rem] font-medium text-bone">{c.name}</h2>
                  <StatusPill status={c.status} />
                </div>
                {c.brandName && <p className="mt-1 text-[0.9rem] text-mute">{c.brandName}</p>}
                <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-line pt-5">
                  <div>
                    <dt className="text-[0.85rem] text-mute">Views</dt>
                    <dd className="display mt-1 text-[1.8rem] leading-none tabular-nums text-bone">{compact(c.views)}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.85rem] text-mute">Videos</dt>
                    <dd className="display mt-1 text-[1.8rem] leading-none tabular-nums text-bone">{whole(c.videos)}</dd>
                  </div>
                </dl>
                {(c.startsAt || c.endsAt) && (
                  <p className="mt-4 text-[0.85rem] text-dim">
                    {c.startsAt ? shortDate(c.startsAt) : "Started"} to {c.endsAt ? shortDate(c.endsAt) : "ongoing"}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-[20px] border border-dashed border-line-2 px-6 py-14 text-center text-mute">No campaigns are shared with you yet. Your Viralytics contact will add them.</p>
      )}
    </>
  );
}
