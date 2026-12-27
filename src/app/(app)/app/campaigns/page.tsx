import Link from "next/link";
import { Plus } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { myCampaigns, type MyCampaign } from "@/lib/server/clipper";
import { Empty, PageTitle } from "@/components/app/Shell";
import { Tabs } from "@/components/admin/Filters";
import { Pill, PlatformRow, StatusPill } from "@/components/earn/bits";
import { CampaignArt } from "@/components/campaign/Art";
import { Meter } from "@/components/earn/Meter";
import { ghostButton, primaryButton } from "@/components/app/Cards";
import { compact, count, money, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "My campaigns" };

const VIEWS = [
  ["ALL", "Active"],
  ["ended", "Ended"],
] as const;

function JoinStatus({ c }: { c: MyCampaign }) {
  if (c.removed) return <Pill tone="bad">Removed by the team</Pill>;
  if (c.application === "PENDING" && c.accountsIn === 0) return <Pill tone="warn">Application in review</Pill>;
  if (c.application === "REJECTED" && c.accountsIn === 0) return <Pill tone="bad">Not approved</Pill>;
  if (c.accountsIn > 0)
    return (
      <Pill tone="live">
        {c.accountsIn} account{c.accountsIn === 1 ? "" : "s"} in{c.accountsWaiting ? `, ${c.accountsWaiting} in review` : ""}
      </Pill>
    );
  return <Pill>Joined</Pill>;
}

/** Clips can be sent once the campaign is live and at least one account (or none needed) is in. */
const canSubmit = (c: MyCampaign) => c.status === "ACTIVE" && !c.removed && !((c.application === "PENDING" || c.application === "REJECTED") && c.accountsIn === 0);

function Row({ c }: { c: MyCampaign }) {
  const numbers = [
    { l: "Earned", v: money(c.estimated, c.currency, { cents: true }) },
    { l: "Views", v: compact(c.views) },
    { l: "Clips", v: whole(c.clips), note: c.pendingClips ? `${c.pendingClips} in review` : `${c.approvedClips} approved` },
  ];
  return (
    // The whole row opens the campaign (the name's link is stretched over it); Submit sits above that.
    <li data-dm className="group relative grid gap-x-7 gap-y-5 border-b border-line py-7 first:pt-6 sm:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1.1fr)_minmax(0,1fr)] xl:items-center">
      {/* The campaign photo, the same one its card uses in Discover, so it's recognisable at a glance. */}
      <div className="dm-rise relative aspect-[16/9] overflow-hidden rounded-[14px] sm:aspect-[4/3] [&_img]:transition-transform [&_img]:duration-700 [&_img]:ease-[var(--ease-out-expo)] group-hover:[&_img]:scale-[1.04]">
        <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 640px) 230px, 100vw">
          <span className="absolute left-3 top-3">
            <StatusPill status={c.status} />
          </span>
        </CampaignArt>
      </div>
      <div className="dm-rise min-w-0 [--i:1]">
        <p className="text-[0.9375rem] text-mute">{c.brandName || "Viralytics"}</p>
        <Link href={`/app/campaigns/${c.id}`} className="wide mt-0.5 line-clamp-2 text-[1.35rem] font-semibold leading-tight text-bone transition-colors after:absolute after:inset-0 group-hover:text-signal">
          {c.name}
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <JoinStatus c={c} />
          <PlatformRow platforms={c.platforms} />
        </div>
        <Meter value={c.stats.progress} ticks={40} height={10} className="mt-5" />
        <p className="mt-2.5 text-[0.9rem] text-mute">
          {c.budget ? `${money(c.stats.remaining ?? 0, c.currency)} of ${money(c.budget, c.currency)} left` : "No budget cap"}, {c.timeLeft.toLowerCase()}
        </p>
      </div>
      <div className="dm-rise [--i:2] sm:col-span-2 xl:col-span-1">
        <dl className="grid grid-cols-3 gap-4">
          {numbers.map((n) => (
            <div key={n.l} className="min-w-0">
              <dt className="text-[0.875rem] text-mute">{n.l}</dt>
              <dd className="display mt-1.5 text-[clamp(1.2rem,5vw,1.5rem)] leading-none tabular-nums text-bone">{n.v}</dd>
              {n.note && <dd className="mt-1.5 text-[0.8125rem] text-dim">{n.note}</dd>}
            </div>
          ))}
        </dl>
        {canSubmit(c) && (
          <Link href={`/app/campaigns/${c.id}/submit`} className="relative mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-ember max-sm:w-full">
            <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden /> Submit clips
          </Link>
        )}
      </div>
    </li>
  );
}

export default async function MyCampaigns({ searchParams }: PageProps<"/app/campaigns">) {
  const viewer = await requireViewer("/app/campaigns");
  const sp = (await searchParams) as { show?: string };
  const show = sp.show === "ended" ? "ended" : "ALL";
  const all = await myCampaigns(viewer.id);
  const ended = (c: MyCampaign) => c.status === "CLOSED" || c.status === "ARCHIVED";
  const list = all.filter((c) => (show === "ended" ? ended(c) : !ended(c)));
  const totals = all.reduce((t, c) => ({ earned: t.earned + c.estimated, views: t.views + c.views, clips: t.clips + c.clips }), { earned: 0, views: 0, clips: 0 });
  return (
    <>
      <PageTitle
        title="My campaigns"
        sub={
          all.length ? (
            <>
              {count(all.length, "campaign", "campaigns")} joined. <span className="text-bone">{money(totals.earned, "USD", { cents: true })}</span> estimated from {compact(totals.views)} views on {count(totals.clips, "clip", "clips")}.
            </>
          ) : (
            "Campaigns you join show up here with your own views, clips and earnings in each."
          )
        }
        action={
          <Link href="/app/discover" className={ghostButton}>
            Find a campaign
          </Link>
        }
      />
      {all.length > 0 && (
        <div>
          <Tabs base="/app/campaigns" param="show" value={show} options={VIEWS} query={sp} counts={{ ALL: whole(all.filter((c) => !ended(c)).length), ended: whole(all.filter(ended).length) }} />
        </div>
      )}
      {list.length ? (
        <ul>
          {list.map((c) => (
            <Row key={c.id} c={c} />
          ))}
        </ul>
      ) : all.length ? (
        <div className="pt-6"><Empty title={show === "ended" ? "None of your campaigns have ended" : "No active campaigns"}>{show === "ended" ? "Ended campaigns keep your clips and earnings here." : "Your campaigns have all ended. Find a new one in Discover."}</Empty></div>
      ) : (
        <Empty
          title="You haven't joined a campaign yet"
          action={
            <Link href="/app/discover" className={primaryButton}>
              Find a campaign
            </Link>
          }
        >
          Read a brief and join with your accounts. It shows up here straight away.
        </Empty>
      )}
    </>
  );
}
