import Link from "next/link";
import { requireViewer } from "@/lib/server/auth";
import { myCampaigns, type MyCampaign } from "@/lib/server/clipper";
import { Empty, PageTitle } from "@/components/app/Shell";
import { Tabs } from "@/components/admin/Filters";
import { Pill, PlatformRow, StatusPill } from "@/components/earn/bits";
import { CampaignArt } from "@/components/campaign/Art";
import { Meter } from "@/components/earn/Meter";
import { compact, money, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "My campaigns" };

const VIEWS = [
  ["ALL", "Active"],
  ["ended", "Ended"],
] as const;

function JoinStatus({ c }: { c: MyCampaign }) {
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

function Row({ c }: { c: MyCampaign }) {
  const numbers = [
    { l: "Earned", v: money(c.estimated, c.currency, { cents: true }), hot: c.estimated > 0 },
    { l: "Views", v: compact(c.views) },
    { l: "Clips", v: whole(c.clips), note: c.pendingClips ? `${c.pendingClips} in review` : `${c.approvedClips} approved` },
  ];
  return (
    <li>
      <Link
        href={`/app/campaigns/${c.id}`}
        className="group grid gap-5 rounded-[22px] bg-panel p-3 ring-1 ring-line transition-colors hover:bg-panel-2 hover:ring-line-2 sm:grid-cols-[200px_minmax(0,1fr)] sm:p-3.5 lg:grid-cols-[220px_minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center"
      >
        {/* The campaign photo, the same one its card uses in Discover, so it's recognisable at a glance. */}
        <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] sm:aspect-[4/3] sm:h-full sm:min-h-[150px]">
          <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 1024px) 220px, (min-width: 640px) 200px, 100vw">
            <span className="absolute left-2.5 top-2.5">
              <StatusPill status={c.status} />
            </span>
          </CampaignArt>
        </div>
        <div className="min-w-0 px-1.5 sm:px-0 sm:py-1.5">
          <p className="text-[0.875rem] text-mute">{c.brandName || "Viralytics"}</p>
          <p className="truncate text-[1.15rem] font-medium text-bone group-hover:text-signal">{c.name}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <JoinStatus c={c} />
            <PlatformRow platforms={c.platforms} className="ml-1" />
          </div>
          <Meter value={c.stats.progress} ticks={40} height={12} className="mt-4" />
          <p className="mt-2 text-[0.85rem] text-mute">
            {c.budget ? `${money(c.stats.remaining ?? 0, c.currency)} of ${money(c.budget, c.currency)} left` : "No budget cap"}, {c.timeLeft.toLowerCase()}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-2 px-1.5 pb-1.5 sm:col-span-2 sm:px-0 sm:pb-0 lg:col-span-1 lg:pr-2">
          {numbers.map((n) => (
            <div key={n.l} className="rounded-2xl bg-ink/60 p-3.5">
              <dt className="text-[0.8rem] text-mute">{n.l}</dt>
              <dd className={`display mt-1 text-[1.25rem] leading-none ${n.hot ? "text-go" : "text-bone"}`}>{n.v}</dd>
              {n.note && <dd className="mt-1 text-[0.75rem] text-dim">{n.note}</dd>}
            </div>
          ))}
        </dl>
      </Link>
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
        sub={all.length ? `${all.length} campaigns joined. ${money(totals.earned, "USD", { cents: true })} estimated from ${compact(totals.views)} views on ${whole(totals.clips)} clips.` : "Campaigns you join show up here with your own views, clips and earnings in each."}
        action={
          <Link href="/app/discover" className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
            Find a campaign
          </Link>
        }
      />
      {all.length > 0 && (
        <div className="mb-6">
          <Tabs base="/app/campaigns" param="show" value={show} options={VIEWS} query={sp} />
        </div>
      )}
      {list.length ? (
        <ul className="space-y-3">
          {list.map((c) => (
            <Row key={c.id} c={c} />
          ))}
        </ul>
      ) : all.length ? (
        <Empty title={show === "ended" ? "None of your campaigns have ended" : "No active campaigns"}>{show === "ended" ? "Ended campaigns keep your clips and earnings here." : "Your campaigns have all ended. Find a new one in Discover."}</Empty>
      ) : (
        <Empty title="You haven't joined a campaign yet">
          Open <Link href="/app/discover" className="text-bone underline underline-offset-4">Discover</Link>, read a brief and join with your accounts. It shows up here straight away.
        </Empty>
      )}
    </>
  );
}
