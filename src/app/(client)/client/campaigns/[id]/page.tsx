import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { clientCampaign, requireClient } from "@/lib/server/clients";
import { Panel, Stat } from "@/components/app/Shell";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { compact, shortDate, whole } from "@/lib/format";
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
  const r = await clientCampaign(id);
  if (!r) notFound();
  const { c } = r;
  return (
    <>
      <Link href="/client" className="mb-4 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All campaigns
      </Link>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[clamp(2rem,4vw,3rem)] text-bone">{c.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-mute">
            <StatusPill status={c.status} />
            {c.brandName ?? ""}
            {c.startsAt || c.endsAt ? ` ${c.startsAt ? shortDate(c.startsAt) : "Started"} to ${c.endsAt ? shortDate(c.endsAt) : "ongoing"}` : ""}
          </p>
        </div>
        <a href={`/client/campaigns/${c.id}/export`} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
          Download CSV
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total views" value={compact(r.views)} hint={r.goal ? `${Math.round((r.goalShare ?? 0) * 100)}% of the ${compact(r.goal)} goal` : undefined} />
        <Stat label="Videos posted" value={whole(r.videos)} hint={`${whole(r.approved)} approved, ${whole(r.pending)} in review`} />
        <Stat label="Likes" value={compact(r.likes)} />
        <Stat label="Average views" value={compact(r.videos ? r.views / r.videos : 0)} hint="per video" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel title="Videos posted per day" className="xl:col-span-8">
          <DailyColumns data={r.perDay} unit={["video", "videos"]} />
        </Panel>
        <Panel title="Views by platform" className="xl:col-span-4">
          <Bars
            rows={r.byPlatform.map((p) => ({ key: p.platform, label: platformInfo[p.platform as PlatformKey].label, value: p.views, detail: `${whole(p.videos)} videos` }))}
            empty="No videos yet."
          />
        </Panel>
      </div>

      <Panel title={`Every video (${whole(r.list.length)})`} className="mt-6" pad={false}>
        <div className="overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Video</th>
                <th>Creator</th>
                <th>Status</th>
                <th className="text-right">Views</th>
                <th className="text-right">Likes</th>
                <th>Posted</th>
              </tr>
            </thead>
            <tbody>
              {r.list.map((v) => (
                <tr key={v.id}>
                  <td className="max-w-[360px]">
                    <a href={v.originalUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-bone hover:text-signal">
                      <PlatformGlyph platform={v.platform as PlatformKey} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{host(v.originalUrl)}</span>
                    </a>
                  </td>
                  <td className="text-mute">{v.creatorHandle ? `@${v.creatorHandle}` : ""}</td>
                  <td>
                    <StatusPill status={v.status} />
                  </td>
                  <td className="text-right tabular-nums">{whole(v.viewsCount)}</td>
                  <td className="text-right tabular-nums">{whole(v.likesCount)}</td>
                  <td className="whitespace-nowrap text-mute">{shortDate(v.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!r.list.length && <p className="px-5 py-10 text-center text-mute">No videos yet.</p>}
        </div>
      </Panel>
    </>
  );
}
