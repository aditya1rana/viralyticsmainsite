import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { requireViewer } from "@/lib/server/auth";
import { getPublicCampaign, type CampaignDetail } from "@/lib/server/campaigns";
import { campaignStats, hasJoined } from "@/lib/server/clipper";
import { ActionPanel, BudgetCard, CampaignLeaders, LockedNote, PayoutTiles, Prose, Requirements, RulesList } from "@/components/campaign/Parts";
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

const TABS = [
  ["overview", "Overview"],
  ["rules", "Rules"],
  ["leaderboard", "Leaderboard"],
] as const;
type Tab = (typeof TABS)[number][0];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="text-[1.1rem] font-medium text-bone">{title}</h2>
      <div className="mt-3 text-[0.98rem] leading-relaxed text-bone/80">{children}</div>
    </section>
  );
}

/** What anyone signed in sees before joining: the pitch, the pay and who can join. */
function Preview({ c }: { c: CampaignDetail }) {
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
      <LockedNote className="mt-8" />
    </>
  );
}

function Overview({ c }: { c: CampaignDetail }) {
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
      {c.instructions && (
        <Section title="How to post">
          <Prose text={c.instructions} />
        </Section>
      )}
      {c.hashtags.length > 0 && (
        <Section title="Hashtags">
          <p className="flex flex-wrap gap-2">
            {c.hashtags.map((h) => (
              <span key={h} className="rounded-full border border-line-2 px-3 py-1 text-[0.9rem] text-bone">
                {h}
              </span>
            ))}
          </p>
        </Section>
      )}
    </>
  );
}

function Rules({ c }: { c: CampaignDetail }) {
  return (
    <>
      {c.rules ? (
        <Section title="Rules">
          <RulesList text={c.rules} />
        </Section>
      ) : null}
      {c.guidelines && (
        <Section title="Content guidelines">
          <Prose text={c.guidelines} />
        </Section>
      )}
      <Section title="Who can join and limits">
        <Requirements c={c} />
      </Section>
      <Section title="Before you post">
        <ul className="space-y-2 text-[0.95rem]">
          <li>Post from an account that&apos;s approved in this campaign. Clips from other accounts are rejected.</li>
          <li>Keep the video public until the campaign ends, or it can&apos;t be paid.</li>
          <li>No bought views, engagement pods or reposts of other clippers&apos; videos.</li>
        </ul>
      </Section>
    </>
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

export default async function AppCampaign({ params, searchParams }: PageProps<"/app/campaigns/[id]">) {
  const { id } = await params;
  const viewer = await requireViewer(`/app/campaigns/${id}`);
  const sp = (await searchParams) as { tab?: string };
  const [c, joined] = await Promise.all([getPublicCampaign(id), hasJoined(id, viewer.id)]);
  if (!c) notFound();
  const tab: Tab = joined && TABS.some(([k]) => k === sp.tab) ? (sp.tab as Tab) : "overview";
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
                  {live ? "Submit a clip" : "See your clips"}
                </Link>
              )}
            </div>

            {joined ? (
              <>
                <div role="tablist" aria-label="Campaign sections" className="mt-6 grid grid-cols-3 gap-1 rounded-2xl border border-line bg-ink/60 p-1">
                  {TABS.map(([k, label]) => (
                    <Link
                      key={k}
                      href={k === "overview" ? here : `${here}?tab=${k}`}
                      scroll={false}
                      role="tab"
                      aria-selected={tab === k}
                      className={`flex h-11 items-center justify-center rounded-xl text-[0.9375rem] transition-colors ${tab === k ? "bg-signal/12 text-signal ring-1 ring-signal/30" : "text-mute hover:text-bone"}`}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
                <div className="mt-7">
                  {tab === "overview" && <Overview c={c} />}
                  {tab === "rules" && <Rules c={c} />}
                  {tab === "leaderboard" && (
                    <>
                      <p className="mb-2 text-[0.9375rem] text-mute">Clippers in this campaign ranked by approved views. Everyone&apos;s clips and earnings stay private.</p>
                      <Suspense fallback={<div className="h-64 rounded-2xl bg-panel-2" />}>
                        <CampaignLeaders id={c.id} me={viewer.id} />
                      </Suspense>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="mt-7">
                <Preview c={c} />
              </div>
            )}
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
