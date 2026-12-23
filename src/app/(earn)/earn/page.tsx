import type { Metadata } from "next";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { Accordion } from "@/components/ui/Accordion";
import { DiscordLive } from "@/components/DiscordLive";
import { Button } from "@/components/ui/Button";
import { ArrowLink } from "@/components/ui/Open";
import { Container } from "@/components/ui/Section";
import { SideBand } from "@/components/layout/SideBand";
import { PlatformIcon, platformNames, type Platform } from "@/components/brand/PlatformIcon";
import { AuthCta, AuthCtaFallback } from "@/components/earn/ViewerChip";
import { CampaignCard } from "@/components/earn/CampaignCard";
import { PayCalculator } from "@/components/earn/landing/PayCalculator";
import { ReelStrip } from "@/components/earn/landing/ReelStrip";
import { StepsPlayer } from "@/components/earn/landing/StepsPlayer";
import { ViewsToMoney } from "@/components/earn/landing/ViewsToMoney";
import { earnFaq } from "@/content/faq";
import { reels } from "@/content/reels";
import { JsonLd, faqJsonLd } from "@/components/JsonLd";
import { getViewer } from "@/lib/server/auth";
import { getLiveCampaigns } from "@/lib/server/campaigns";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Viralytics Earn: get paid to clip videos for TikTok, Reels and Shorts" },
  description:
    "Viralytics Earn is a clipping platform: join paid campaigns, post short clips on your own TikTok, Instagram Reels and YouTube Shorts pages, and get paid for the views. Free to join.",
  keywords: ["get paid to clip", "clipping jobs", "clipping platform", "paid clipping campaigns", "content clipping", "clipper", "make money clipping", "TikTok clipping", "YouTube Shorts clipping", "Instagram Reels clipping"],
  alternates: { canonical: "/earn" },
};

const earnJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Viralytics Earn",
  url: site.earnUrl,
  description: "A clipping platform where clippers join paid campaigns, post short clips on their own TikTok, Instagram Reels and YouTube Shorts pages, and get paid for the views.",
  publisher: { "@type": "Organization", name: site.name, url: site.url },
};

const PLATFORMS: Platform[] = ["instagram", "tiktok", "shorts"];

const RULES = [
  "Follow each campaign's brief: content, captions, tags and disclosure requirements.",
  "Only post on platforms the campaign allows, inside the campaign window.",
  "No bought views, bots, engagement pods or other artificial activity.",
  "Don't alter approved edits in reposting campaigns.",
  "Respect platform rules and the creators and brands you clip for.",
];


function Cta({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Suspense fallback={<AuthCtaFallback size={size} />}>
      <AuthCta size={size} />
    </Suspense>
  );
}

/** The Discord invite is only useful before signing in; signed-in clippers are already in the server. */
async function JoinDiscordLink() {
  if (await getViewer()) return null;
  return (
    <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="text-[0.9375rem] text-mute underline-offset-4 transition-colors hover:text-bone hover:underline">
      Not in the Discord yet? Join it first
    </a>
  );
}

/** Live campaigns, when there are any: three with the most budget left. Hidden when there are none. */
async function LiveNow() {
  // The page must still open when the database can't be reached; it just leaves this section out.
  const live = (
    await getLiveCampaigns().catch((e) => {
      console.error("[earn] live campaigns unavailable", e);
      return [];
    })
  ).slice(0, 3);
  if (!live.length) return null;
  return (
    <section className="border-t border-line py-16 sm:py-24">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="display text-[clamp(2.4rem,6vw,5rem)]">Paying right now.</h2>
          <p className="text-mute">Sign in to join one and get the full brief.</p>
        </div>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {live.map((c) => (
            <li key={c.id}>
              <CampaignCard c={c} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

export default function EarnPage() {
  return (
    <>
      <JsonLd data={earnJsonLd} />
      <JsonLd data={faqJsonLd(earnFaq)} />
      <section className="relative isolate overflow-hidden pb-14 pt-9 sm:pt-16 lg:flex lg:min-h-[calc(100svh-68px)] lg:items-center lg:pt-10">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(55%_60%_at_78%_45%,rgba(255,90,31,0.17),transparent_100%)]" />
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <h1 className="display earn-rise text-[clamp(2.9rem,12.6vw,4.4rem)] leading-[0.9] lg:text-[clamp(3.6rem,6.5vw,6rem)]">
                <span className="block">Clip it. Post it.</span>
                <span className="block text-signal">Get paid for the views.</span>
              </h1>
              <p className="earn-rise mt-6 max-w-xl text-lg leading-relaxed text-mute [animation-delay:80ms]">
                Join a campaign, post clips on your own pages, and earn for every thousand approved views they get.
              </p>
              <div className="earn-rise mt-8 flex flex-col items-start gap-4 [animation-delay:160ms] sm:flex-row sm:items-center">
                <Cta size="lg" />
                <Suspense fallback={null}>
                  <JoinDiscordLink />
                </Suspense>
              </div>
              <ul className="earn-rise mt-9 flex flex-wrap gap-x-6 gap-y-3 [animation-delay:240ms]" aria-label="Platforms you can post on">
                {PLATFORMS.map((p) => (
                  <li key={p} className="flex items-center gap-2.5 text-[0.9375rem] text-mute">
                    <PlatformIcon name={p} className="h-[18px] w-[18px] text-bone" />
                    {platformNames[p]}
                  </li>
                ))}
              </ul>
            </div>
            <div className="earn-rise [animation-delay:200ms] lg:col-span-6">
              <ViewsToMoney reels={reels} />
            </div>
          </div>
        </Container>
      </section>

      <section aria-label="Clips from the network" className="pb-16 sm:pb-20">
        <ReelStrip reels={reels} />
      </section>

      <section id="how" className="scroll-mt-16 border-t border-line py-16 sm:py-24 lg:py-32">
        <Container>
          <h2 className="display text-[clamp(2.4rem,6vw,5rem)] text-balance">
            From Discord to paid in <span className="text-signal">four steps.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-pretty text-lg text-mute">Everything runs through our community server: campaigns, briefs and announcements.</p>
          <div className="mt-6 sm:mt-12">
            <StepsPlayer />
          </div>
        </Container>
      </section>

      <Suspense fallback={null}>
        <LiveNow />
      </Suspense>

      <section id="pay" className="scroll-mt-16 border-t border-line py-16 sm:py-24 lg:py-32">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display max-w-4xl text-[clamp(2.4rem,6vw,5rem)] text-balance">Work out what you could make.</h2>
            <p className="max-w-sm text-lg text-mute">Move the sliders. Pay is approved views times the campaign&apos;s rate.</p>
          </div>
          <div className="mt-10">
            <PayCalculator />
          </div>
        </Container>
      </section>

      <section className="border-t border-line py-16 sm:py-24 lg:py-32">
        <Container className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="display text-[clamp(2.4rem,6vw,5rem)] text-balance">
              Real views <span className="text-signal">only.</span>
            </h2>
            <p className="mt-5 max-w-md text-pretty text-lg leading-relaxed text-mute">
              Campaigns only work when the reach is real. Submissions are reviewed, and views that can&apos;t be verified don&apos;t count.
            </p>
            <ArrowLink href="/docs/for-clippers" tone="mute" className="mt-6 min-h-11">
              Read the clipper guide
            </ArrowLink>
          </div>
          <ul className="border-t border-line-2 lg:col-span-7">
            {RULES.map((r) => (
              <li key={r} className="group flex items-baseline gap-4 border-b border-line py-4 text-lg text-bone/90 sm:text-xl">
                <Check aria-hidden strokeWidth={3} className="h-4 w-4 shrink-0 text-signal transition-transform duration-300 group-hover:scale-125" />
                <span className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1">{r}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* The community, with its live member count */}
      <section className="border-t border-line bg-ink-2 py-16 sm:py-24">
        <Container className="grid grid-cols-1 items-end gap-x-14 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="display text-[clamp(2.4rem,6vw,5rem)] text-balance">
              Clip for brands. <span className="text-signal">Get paid on results.</span>
            </h2>
            <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-mute">
              Join a community of {site.clippersLabel} clippers working on short-form campaigns for brands, creators, podcasters and artists.
            </p>
          </div>
          <div className="lg:col-span-4">
            <p className="flex items-center gap-3 text-mute">
              <PlatformIcon name="discord" className="h-6 w-6 shrink-0 text-[#8b93ff]" />
              <span>
                <span className="block text-bone">Viralytics Discord</span>
                <DiscordLive variant="inline" className="text-[0.9375rem]" />
              </span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href={site.discordUrl}>Join the Discord</Button>
              <Button href="/docs/for-clippers" variant="ghost" arrow={false}>
                Read the clipper guide
              </Button>
            </div>
          </div>
        </Container>
      </section>

      <section id="questions" className="scroll-mt-16 border-t border-line py-16 sm:py-24">
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <h2 className="display text-[clamp(2.4rem,6vw,4.4rem)] lg:col-span-4">Questions</h2>
          <div className="lg:col-span-8">
            <Accordion items={earnFaq} defaultOpen={null} />
          </div>
        </Container>
      </section>

      <section className="relative isolate overflow-hidden border-t border-line py-24 sm:py-40">
        {/* The network's clips drifting by behind the last call */}
        <div aria-hidden className="absolute inset-0 -z-10 flex -rotate-3 scale-110 flex-col justify-center gap-1">
          <ReelStrip reels={reels} />
          <ReelStrip reels={[...reels].reverse()} back />
        </div>
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_50%_50%,rgba(8,8,8,0.95)_0%,rgba(8,8,8,0.84)_55%,rgba(8,8,8,0.62)_100%)]" />
        <Container className="flex flex-col items-center text-center">
          <h2 className="display max-w-4xl text-[clamp(2.9rem,8vw,7rem)] leading-[0.9] text-balance">
            Your first clip can go out <span className="text-signal">today.</span>
          </h2>
          <p className="mt-6 max-w-xl text-pretty text-lg text-mute">Campaigns, briefs and payouts all live in your dashboard once you sign in.</p>
          <div className="mt-10">
            <Cta size="lg" />
          </div>
        </Container>
      </section>

      <SideBand to="brands" title="Got videos of your own?" body="Our clippers cut and post them for you." />
    </>
  );
}
