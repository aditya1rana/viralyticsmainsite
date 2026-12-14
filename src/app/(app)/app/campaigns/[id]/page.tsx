import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronRight, CircleCheck } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { getCampaignContent, getPublicCampaign, type CampaignDetail } from "@/lib/server/campaigns";
import { campaignStats, hasJoined } from "@/lib/server/clipper";
import { ActionPanel, BudgetCard, CampaignDetails, ContentLinks, ContentLock, PayoutTiles, Prose, Requirements } from "@/components/campaign/Parts";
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
    <section className="mt-8 first:mt-0">
      <h2 className="text-[1.1rem] font-medium text-bone">{title}</h2>
      <div className="mt-3 text-[0.98rem] leading-relaxed text-bone/80">{children}</div>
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
      {!joined && hasContent && <ContentLock className="mt-8" />}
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
        <li key={t} className="flex gap-3 text-[0.95rem]">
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
    <Link href={`/app/campaigns/${c.id}/submit`} className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center transition-opacity hover:opacity-80">
      {rows.map((r) => (
        <span key={r.l}>
          <span className="block tabular-nums text-bone">{r.v}</span>
          <span className="block text-[0.8rem] text-dim">{r.l}</span>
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
  const live = c.status === "ACTIVE";

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[0.9375rem] text-mute">
        <Link href={joined ? "/app/campaigns" : "/app/discover"} className="hover:text-bone">
          {joined ? "My campaigns" : "Discover"}
        </Link>
        <ChevronRight className="h-4 w-4 text-dim" aria-hidden />
        <span className="truncate text-bone">{c.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <div className="rounded-[22px] border border-line bg-panel p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.05] text-bone">{c.name}</h1>
                <p className="mt-2 text-[0.9375rem] text-mute">
                  By <span className="text-bone">{c.brandName || "Viralytics"}</span>, {c.startsAt ? "launched" : "posted"}{" "}
                  <span className="text-bone">{shortDate(c.startsAt ?? c.createdAt)}</span>
                </p>
              </div>
              {joined && (
                <Link
                  href={`${here}/submit`}
                  className="inline-flex h-11 shrink-0 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-ember xl:hidden"
                >
                  {live ? "Submit a clip" : c.analyticsRequired ? "Upload analytics" : "See your clips"}
                </Link>
              )}
            </div>

            {joined && c.analyticsRequired && (
              <Link href={`${here}/submit?status=APPROVED`} className="mt-6 block rounded-2xl border border-flare/40 bg-flare/5 px-4 py-3.5 transition-colors hover:border-flare/70">
                <span className="block font-medium text-bone">Upload your analytics</span>
                <span className="mt-0.5 block text-[0.9rem] text-mute">
                  This campaign needs screenshots or a screen recording of each approved clip&apos;s analytics. Your earnings here are paid once they&apos;re approved.
                </span>
              </Link>
            )}

            <div className="mt-7">
              <Brief c={c} joined={joined} hasContent={c.hasContent} />
            </div>
          </div>
        </div>

        <aside className="space-y-4 xl:col-span-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] border border-line">
            <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 1280px) 30vw, 100vw" priority>
              <div className="absolute inset-x-5 top-5 flex items-center justify-between">
                <StatusPill status={c.status} />
                <span className="rounded-full bg-ink/55 px-2.5 py-1.5 backdrop-blur-md">
                  <PlatformRow platforms={c.platforms} className="text-bone" />
                </span>
              </div>
              <div className="absolute inset-x-5 bottom-5">
                <p className="display text-[clamp(1.5rem,2.4vw,2rem)] uppercase leading-[0.95] text-bone">{c.brandName || c.name}</p>
                <p className="mt-2 text-[0.9375rem] text-bone/75">
                  <span className="text-bone">{rate.big}</span> {rate.small}, {c.timeLeft.toLowerCase()}
                </p>
              </div>
            </CampaignArt>
          </div>

          <BudgetCard c={c}>
            {joined && (
              <Suspense fallback={<div className="mt-4 h-12 border-t border-line" />}>
                <MyNumbers c={c} userId={viewer.id} />
              </Suspense>
            )}
          </BudgetCard>

          <div className="rounded-[22px] border border-line bg-panel p-5 xl:sticky xl:top-[84px]">
            <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-panel-2" />}>
              <ActionPanel c={c} here={here} />
            </Suspense>
          </div>
        </aside>
      </div>
    </>
  );
}
