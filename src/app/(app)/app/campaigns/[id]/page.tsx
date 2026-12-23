import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { getCampaignContent, getPublicCampaign, type CampaignDetail } from "@/lib/server/campaigns";
import { campaignStats, hasJoined } from "@/lib/server/clipper";
import { ActionPanel, BudgetCard, CampaignDetails, ContentLinks, ContentLock, PayoutTiles, Prose, Requirements } from "@/components/campaign/Parts";
import { BackLink } from "@/components/app/Shell";
import { PlatformRow, StatusPill } from "@/components/earn/bits";
import { CampaignArt } from "@/components/campaign/Art";
import { rateLine } from "@/components/earn/CampaignCard";
import { compact, money, shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/app/campaigns/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getPublicCampaign(id).catch(() => null);
  return { title: c?.name ?? "Campaign" };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section data-dm className="drule mt-11 pt-5 first:mt-0">
      <h2 className="wide text-[1.25rem] font-semibold text-bone">{title}</h2>
      <div className="dm-rise mt-4 max-w-[72ch] text-[1.0313rem] leading-relaxed text-bone/80">{children}</div>
    </section>
  );
}

/** The whole brief on one page. Clippers already in the campaign also get the content and the posting checklist. */
async function Brief({ c, joined, hasContent }: { c: CampaignDetail; joined: boolean; hasContent: boolean }) {
  const links = joined && hasContent ? await getCampaignContent(c.id) : [];
  return (
    <>
      {c.description && (
        <Section title="The brief">
          <Prose text={c.description} />
        </Section>
      )}
      <Section title="Payouts">
        <PayoutTiles c={c} />
      </Section>
      <Section title="Who can join">
        <Requirements c={c} />
      </Section>
      <CampaignDetails c={c} Section={Section} />
      {links.length > 0 && (
        <Section title="Content">
          <ContentLinks links={links} />
        </Section>
      )}
      {!joined && hasContent && <ContentLock className="mt-11" />}
      {joined && (
        <Section title="Before you post">
          <BeforeYouPost />
        </Section>
      )}
    </>
  );
}

const CHECKS = [
  "Post from an account that's approved in this campaign. Clips from other accounts are rejected.",
  "Keep the video public until the campaign ends, or it can't be paid.",
  "No bought views, engagement pods or reposts of other clippers' videos.",
];

function BeforeYouPost() {
  return (
    <ul className="space-y-2.5">
      {CHECKS.map((t) => (
        <li key={t} className="flex gap-3">
          <CircleCheck className="mt-0.5 h-[18px] w-[18px] shrink-0 text-go" aria-hidden />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** The viewer's own totals in this campaign, under the budget. */
async function MyNumbers({ c, userId }: { c: CampaignDetail; userId: string }) {
  const m = await campaignStats(userId, c.id);
  if (!m) return null;
  const rows = [
    { l: "Your clips", v: whole(m.total) },
    { l: "Approved views", v: compact(m.approvedViews) },
    { l: "You earned", v: money(m.estimated, c.currency, { cents: true }) },
  ];
  return (
    <Link href={`/app/campaigns/${c.id}/submit`} className="group mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5">
      {rows.map((r) => (
        <span key={r.l} className="min-w-0">
          <span className="display block text-[1.35rem] leading-none tabular-nums text-bone transition-colors group-hover:text-signal">{r.v}</span>
          <span className="mt-1.5 block text-[0.875rem] text-mute">{r.l}</span>
        </span>
      ))}
    </Link>
  );
}

export default async function AppCampaign({ params }: PageProps<"/app/campaigns/[id]">) {
  const { id } = await params;
  const viewer = await requireViewer(`/app/campaigns/${id}`);
  const [c, joined] = await Promise.all([getPublicCampaign(id), hasJoined(id, viewer.id)]);
  if (!c) notFound();
  const rate = rateLine(c);
  const here = `/app/campaigns/${c.id}`;

  return (
    <>
      <BackLink href={joined ? "/app/campaigns" : "/app/discover"} label={joined ? "My campaigns" : "Discover"} />

      {/* The campaign's own picture is the top of the page, its name on it. */}
      <header className="relative -mx-4 min-h-[340px] overflow-hidden sm:mx-0 sm:aspect-[21/9] sm:min-h-0 sm:w-full sm:rounded-[18px]">
        <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 1520px) 1180px, 100vw" priority>
          <div className="absolute inset-x-4 top-5 flex items-center justify-between sm:inset-x-7 sm:top-6">
            <StatusPill status={c.status} />
            <PlatformRow platforms={c.platforms} className="text-bone drop-shadow-[0_1px_6px_rgba(0,0,0,.6)] [&_svg]:h-5 [&_svg]:w-5" />
          </div>
          <div className="absolute inset-x-4 bottom-5 sm:inset-x-7 sm:bottom-7">
            <p className="dm-rise text-[0.9688rem] text-bone/80">
              By {c.brandName || "Viralytics"}, {c.startsAt ? "launched" : "posted"} {shortDate(c.startsAt ?? c.createdAt)}
            </p>
            <h1 className="display mt-2 max-w-[20ch] text-balance text-[clamp(2.1rem,5vw,3.9rem)] text-bone">
              <span className="dtitle">
                <span>{c.name}</span>
              </span>
            </h1>
          </div>
        </CampaignArt>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-x-14 gap-y-12 xl:grid-cols-12">
        {/* What it pays and the way in come first on a phone, before the long brief. */}
        <aside className="xl:order-2 xl:col-span-4">
          <div className="space-y-9 xl:sticky xl:top-[92px]">
            <p className="dm-rise flex flex-wrap items-baseline gap-x-2.5">
              <span className="display text-[2.6rem] leading-none text-signal">{rate.big}</span>
              <span className="text-mute">
                {rate.small}, {c.timeLeft.toLowerCase()}
              </span>
            </p>
            <BudgetCard c={c}>
              {joined && (
                <Suspense fallback={<div className="mt-6 h-16 border-t border-line" />}>
                  <MyNumbers c={c} userId={viewer.id} />
                </Suspense>
              )}
            </BudgetCard>
            <div id="join" className="drule scroll-mt-24 pt-5">
              <Suspense fallback={<div className="skel h-40 rounded-lg" />}>
                <ActionPanel c={c} here={here} />
              </Suspense>
            </div>
          </div>
        </aside>

        <div className="min-w-0 xl:col-span-8">
          {joined && c.analyticsRequired && (
            <Link href={`${here}/submit?status=APPROVED`} className="group mb-11 flex items-start gap-4 border-l-2 border-flare py-1 pl-5">
              <span>
                <span className="block text-[1.0625rem] font-medium text-bone transition-colors group-hover:text-signal">Upload your analytics</span>
                <span className="mt-1 block max-w-[60ch] text-[0.9688rem] text-mute">This campaign needs screenshots or a screen recording of each approved clip&apos;s analytics. Your earnings here are paid once they&apos;re approved.</span>
              </span>
            </Link>
          )}
          <Brief c={c} joined={joined} hasContent={c.hasContent} />
        </div>
      </div>
    </>
  );
}
