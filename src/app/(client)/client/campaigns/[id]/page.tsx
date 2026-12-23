import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { bestVideos, clientCampaign, requireClient } from "@/lib/server/clients";
import { PageTitle, Panel, Stat, Stats } from "@/components/app/Shell";
import { ghostButton } from "@/components/app/Cards";
import { LongTable } from "@/components/app/LongTable";
import { Num } from "@/components/app/Num";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { BestVideos } from "@/components/client/BestVideos";
import { GoalBar } from "@/components/client/GoalBar";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { compact, count, line, runs, shortDate, whole } from "@/lib/format";
import { platformInfo, type PlatformKey } from "@/lib/platforms";

// Per-client page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata: Metadata = { title: "Campaign report" };

const host = (url: string) => url.replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\/$/, "");

export default async function ClientCampaign({ params }: PageProps<"/client/campaigns/[id]">) {
  const client = await requireClient();
  const { id } = await params;
  // Only campaigns assigned to this client; anything else looks like it doesn't exist.
  if (!client.campaignIds.includes(id)) notFound();
  const [r, best] = await Promise.all([clientCampaign(id), bestVideos([id])]);
  if (!r) notFound();
  const { c } = r;
  const views = whole(r.views);
  // Rejected videos, and ones still being checked, stay in the list but not in the totals.
  const uncounted = r.list.length - r.videos;
  const about = line(c.brandName !== c.name && c.brandName, runs(c.startsAt, c.endsAt));
  return (
    <>
      <PageTitle
        title={c.name}
        back={{ href: "/client", label: "All campaigns" }}
        sub={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <StatusPill status={c.status} />
            {about}
          </span>
        }
        action={
          <a href={`/client/campaigns/${c.id}/export`} className={ghostButton}>
            <Download className="h-4 w-4" aria-hidden /> Download CSV
          </a>
        }
      />

      <section aria-label="Total views" className="@container">
        <p className="dm-rise text-[1.0313rem] text-mute">Total views</p>
        <p className="display mt-3 text-bone" style={{ fontSize: `clamp(3rem, ${Math.round(150 / Math.max(6, views.length))}cqi, 8.5rem)`, lineHeight: 0.95 }}>
          <Num value={views} />
        </p>
        {r.goal > 0 && (
          <div className="mt-7 max-w-3xl">
            <GoalBar views={r.views} goal={r.goal} big />
          </div>
        )}
      </section>

      <div className="mt-12">
        <Stats className="grid-cols-2 lg:grid-cols-4">
          <Stat label="Videos posted" value={whole(r.videos)} hint={`${whole(r.approved)} approved, ${whole(r.pending)} in review`} />
          <Stat label="Creators" value={whole(r.creators)} hint="posting for you" />
          <Stat label="Average views" value={compact(r.videos ? r.views / r.videos : 0)} hint="per video" />
          <Stat label="Likes" value={compact(r.likes)} />
        </Stats>
      </div>

      <BestVideos videos={best} />

      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <Panel title="Videos posted per day" className="xl:col-span-8">
          <DailyColumns data={r.perDay} unit={["video", "videos"]} />
        </Panel>
        <Panel title="Views by platform" className="xl:col-span-4">
          <Bars
            rows={r.byPlatform.map((p) => ({ key: p.platform, label: platformInfo[p.platform as PlatformKey].label, value: p.views, detail: count(p.videos, "video", "videos") }))}
            empty="No videos yet."
          />
        </Panel>
      </div>

      <Panel title={`Every video (${whole(r.list.length)})`} hint={r.list.length ? `${count(r.list.length, "video", "videos")}, most watched first.${uncounted > 0 ? ` ${whole(uncounted)} rejected or still being checked, so not in the totals.` : ""}` : undefined} className="mt-14">
        {r.list.length ? (
          <LongTable head={["Video", "Creator", "Status", ">Views", ">Likes", ">Posted"]} first={100} more={`Show all ${whole(r.list.length)} videos`}>
            {r.list.map((v) => (
              <tr key={v.id}>
                <td className="max-w-[360px]">
                  <a href={v.originalUrl} target="_blank" rel="noopener noreferrer" className="hit flex items-center gap-2.5 text-bone transition-colors hover:text-signal">
                    <PlatformGlyph platform={v.platform as PlatformKey} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{host(v.originalUrl)}</span>
                  </a>
                </td>
                <td data-l="Creator" className="text-mute">{v.creatorHandle ? `@${v.creatorHandle}` : null}</td>
                <td data-l="Status">
                  {v.status === "FLAGGED" ? <StatusPill status="PENDING" label="Being checked" /> : <StatusPill status={v.status} />}
                </td>
                <td data-l="Views" className="text-right text-bone">{whole(v.viewsCount)}</td>
                <td data-l="Likes" className="text-right">{whole(v.likesCount)}</td>
                <td data-l="Posted" className="whitespace-nowrap text-right text-mute">{shortDate(v.createdAt)}</td>
              </tr>
            ))}
          </LongTable>
        ) : (
          <p className="text-mute">Videos show here as creators post them.</p>
        )}
      </Panel>
    </>
  );
}
