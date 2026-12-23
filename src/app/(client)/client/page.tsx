import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { bestVideos, clientCampaignList, requireClient } from "@/lib/server/clients";
import { Empty, Panel, Stat, Stats } from "@/components/app/Shell";
import { Num } from "@/components/app/Num";
import { CampaignArt } from "@/components/campaign/Art";
import { BestVideos } from "@/components/client/BestVideos";
import { GoalBar } from "@/components/client/GoalBar";
import { StatusPill } from "@/components/earn/bits";
import { compact, line, runs, whole } from "@/lib/format";

// Per-client page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata: Metadata = { title: "Campaigns" };

export default async function ClientHome() {
  const client = await requireClient();
  const [campaigns, best] = await Promise.all([clientCampaignList(client.campaignIds), bestVideos(client.campaignIds)]);
  const sum = (k: "views" | "videos" | "likes") => campaigns.reduce((n, c) => n + c[k], 0);
  const views = whole(sum("views"));
  const videos = sum("videos");
  const live = campaigns.filter((c) => c.status === "ACTIVE").length;

  if (!campaigns.length) {
    return (
      <>
        <h1 className="display mb-10 text-[clamp(2.3rem,5vw,3.6rem)] text-bone">Hi, {client.name}</h1>
        <Empty title="No campaigns yet">Your Viralytics contact will share them with you here.</Empty>
      </>
    );
  }
  return (
    <>
      <header className="mb-11">
        <h1 className="wide text-[clamp(1.6rem,3.6vw,2.3rem)] font-semibold leading-tight text-bone">Hi, {client.name}</h1>
        <p className="mt-2 text-[1.0313rem] text-mute">Your campaigns with Viralytics. Numbers update as the team tracks new views.</p>
      </header>
      <div className="@container">
        <p className="dm-rise text-[1.0313rem] text-mute">Your videos have reached</p>
        <p className="display mt-3 text-bone" style={{ fontSize: `clamp(3rem, ${Math.round(158 / Math.max(6, views.length))}cqi, 10rem)`, lineHeight: 0.95 }}>
          <Num value={views} />
        </p>
        <p className="dm-rise mt-4 text-[clamp(1.1rem,2vw,1.5rem)] text-bone [--i:6]">views</p>
      </div>

      <div className="mt-12">
        <Stats className="grid-cols-2 lg:grid-cols-4">
          <Stat label="Videos posted" value={whole(videos)} />
          <Stat label="Average views" value={compact(videos ? sum("views") / videos : 0)} hint="per video" />
          <Stat label="Likes" value={compact(sum("likes"))} />
          <Stat label="Campaigns" value={whole(campaigns.length)} hint={live ? `${live} live now` : "None live now"} />
        </Stats>
      </div>

      <Panel title={campaigns.length === 1 ? "Your campaign" : "Your campaigns"} className="mt-14">
        <ul data-dm className="dm-list border-b border-line">
          {campaigns.map((c) => (
              <li key={c.id} className="border-t border-line first:border-t-0 [&:first-child>a]:pt-1">
                <Link href={`/client/campaigns/${c.id}`} className="group grid grid-cols-[92px_minmax(0,1fr)] items-start gap-x-4 gap-y-4 py-6 sm:grid-cols-[168px_minmax(0,1fr)] sm:items-center sm:gap-x-7 lg:grid-cols-[220px_minmax(0,1fr)_minmax(280px,34%)_20px]">
                  <span className="relative block aspect-square overflow-hidden rounded-[12px] sm:aspect-[16/10]">
                    <span className="absolute inset-0 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]">
                      <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="220px" />
                    </span>
                  </span>
                  <span className="min-w-0">
                    <StatusPill status={c.status} />
                    <span className="wide mt-2.5 block text-[clamp(1.2rem,2.2vw,1.6rem)] font-semibold leading-tight text-bone transition-colors group-hover:text-signal">{c.name}</span>
                    <span className="mt-1.5 block text-[0.9375rem] text-mute">{line(c.brandName !== c.name && c.brandName, runs(c.startsAt, c.endsAt))}</span>
                  </span>
                  <span className="col-span-2 grid grid-cols-2 gap-x-6 gap-y-4 lg:col-span-1">
                    {[
                      { l: "Views", v: compact(c.views) },
                      { l: "Videos", v: whole(c.videos) },
                    ].map((x) => (
                      <span key={x.l}>
                        <span className="block text-[0.9rem] text-mute">{x.l}</span>
                        <span className="display mt-1.5 block text-[2.1rem] leading-none tabular-nums text-bone">{x.v}</span>
                      </span>
                    ))}
                    {c.viewsGoal > 0 && (
                      <span className="col-span-2">
                        <GoalBar views={c.views} goal={c.viewsGoal} />
                      </span>
                    )}
                  </span>
                  <ArrowRight className="hidden h-5 w-5 text-dim transition-[color,translate] duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-1 group-hover:text-signal lg:block" aria-hidden />
                </Link>
              </li>
          ))}
        </ul>
      </Panel>

      <BestVideos videos={best} />
    </>
  );
}
