import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/Section";
import { Meter } from "@/components/earn/Meter";
import { BrandTile, PlatformRow, StatusPill } from "@/components/earn/bits";
import { rateLine } from "@/components/earn/CampaignCard";
import { CampaignArt } from "@/components/campaign/Art";
import { ActionPanel, CampaignDetails, JoinedContent, PayoutTiles, Prose, Requirements } from "@/components/campaign/Parts";
import { getPublicCampaign } from "@/lib/server/campaigns";
import { compact, money, shortDate } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/earn/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getPublicCampaign(id).catch(() => null);
  if (!c) return { title: "Campaign" };
  const rate = rateLine(c);
  return {
    title: `${c.name}: ${rate.big} ${rate.small}`,
    description: c.description?.slice(0, 160) ?? `Clip for ${c.brandName ?? "this campaign"} on Viralytics and get paid for the views.`,
    alternates: { canonical: `/earn/${c.id}` },
  };
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-8 first:border-t-0 first:pt-0">
      <h2 className="wide text-lg font-semibold text-bone">{title}</h2>
      <div className="mt-3 text-[0.98rem] leading-relaxed text-bone/80">{children}</div>
    </section>
  );
}

async function CampaignView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getPublicCampaign(id);
  if (!c) notFound();
  const rate = rateLine(c);
  // Public view: the full brief, pay and rules. Content links and campaign-wide counts stay private.
  const stats = [
    { v: rate.big, l: rate.small },
    { v: c.budget ? money(c.stats.remaining ?? 0, c.currency) : "No cap", l: c.budget ? `left of ${money(c.budget, c.currency)}` : "budget" },
    { v: c.limits.minViewsForPayout ? compact(c.limits.minViewsForPayout) : "None", l: "minimum views per clip" },
    { v: c.endsAt ? shortDate(c.endsAt) : "Open", l: c.endsAt ? "last day" : "no end date" },
  ];

  return (
    <>
      <section className="pb-10 pt-8">
        <Container>
          <Link href="/earn#campaigns" className="inline-flex items-center gap-2 text-[0.9375rem] text-mute transition-colors hover:text-bone">
            <ArrowLeft className="h-4 w-4" aria-hidden /> All campaigns
          </Link>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <BrandTile name={c.brandName || c.name} size={44} />
            <span className="text-mute">{c.brandName || "Viralytics"}</span>
            <StatusPill status={c.status} />
            {c.status === "ACTIVE" && <span className="label text-dim">{c.timeLeft}</span>}
          </div>
          <h1 className="display earn-rise mt-6 max-w-4xl text-[clamp(2.4rem,6vw,4.8rem)] text-balance">{c.name}</h1>
          <dl className="mt-10 grid grid-cols-2 gap-x-5 gap-y-7 sm:gap-x-8 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.l} className="border-t border-line pt-4">
                <dt className="sr-only">{s.l}</dt>
                <dd>
                  <span className="display block text-[clamp(1.5rem,3vw,2.3rem)] leading-none text-bone">{s.v}</span>
                  <span className="label mt-2 block text-mute">{s.l}</span>
                </dd>
              </div>
            ))}
          </dl>
          <Meter value={c.stats.progress} ticks={96} height={28} className="mt-9" />
        </Container>
      </section>

      <Container className="grid grid-cols-1 gap-x-14 gap-y-12 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          {c.description && (
            <Block title="The brief">
              <Prose text={c.description} />
            </Block>
          )}
          <Block title="Payouts">
            <PayoutTiles c={c} />
          </Block>
          <Block title="Who can join">
            <Requirements c={c} />
          </Block>
          <CampaignDetails c={c} Section={Block} />
          <Suspense fallback={null}>
            <JoinedContent id={c.id} hasContent={c.hasContent} Section={Block} />
          </Suspense>
        </div>

        {/* The way in comes before the long brief on a phone, and stays beside it on a wide screen. */}
        <aside className="order-first lg:order-none lg:col-span-4">
          <div className="lg:sticky lg:top-[92px]">
            <div className="relative aspect-[16/9] overflow-hidden rounded-[18px] lg:aspect-[4/3]">
              <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 1024px) 30vw, 100vw" priority>
                <span className="absolute right-4 top-4 rounded-full bg-ink/55 px-2.5 py-1.5 backdrop-blur-md">
                  <PlatformRow platforms={c.platforms} className="text-bone" />
                </span>
              </CampaignArt>
            </div>
            <div className="mt-6">
              <Suspense fallback={<div className="skel h-28 rounded-lg" />}>
                <ActionPanel c={c} here={`/earn/${c.id}`} />
              </Suspense>
            </div>
          </div>
        </aside>
      </Container>
    </>
  );
}

export default function CampaignPage({ params }: PageProps<"/earn/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-[70svh]" />}>
      <CampaignView params={params} />
    </Suspense>
  );
}
