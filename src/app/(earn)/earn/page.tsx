import type { Metadata } from "next";
import { Suspense } from "react";
import { Accordion } from "@/components/ui/Accordion";
import { Container } from "@/components/ui/Section";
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
  alternates: { canonical: "/" },
};

const earnJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Viralytics Earn",
  alternateName: "Viralytics",
  url: site.earnUrl,
  description: "A clipping platform where clippers join paid campaigns, post short clips on their own TikTok, Instagram Reels and YouTube Shorts pages, and get paid for the views.",
  publisher: { "@type": "Organization", name: site.name, url: site.url },
};

const PLATFORMS: Platform[] = ["instagram", "tiktok", "shorts"];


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
  const live = (await getLiveCampaigns()).slice(0, 3);
  if (!live.length) return null;
  return (
    <section className="border-t border-line py-20">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="display text-[clamp(2rem,4.5vw,3.2rem)]">Paying right now</h2>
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
      <section className="relative overflow-hidden pb-16 pt-12 sm:pt-20">
        <div aria-hidden className="vx-banner absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_70%_30%,black_10%,transparent_70%)]" />
        <Container>
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="lg:col-span-6">
              <h1 className="display earn-rise text-[clamp(2.8rem,7vw,5.6rem)] text-balance">Clip it. Post it. Get paid for the views.</h1>
              <p className="earn-rise mt-6 max-w-xl text-lg leading-relaxed text-mute [animation-delay:80ms]">
                Join a campaign, post clips on your own pages, and earn for every thousand approved views they get.
              </p>
              <div className="earn-rise mt-9 flex flex-col items-start gap-4 [animation-delay:160ms] sm:flex-row sm:items-center">
                <Cta size="lg" />
                <Suspense fallback={null}>
                  <JoinDiscordLink />
                </Suspense>
              </div>
              <ul className="earn-rise mt-12 flex flex-wrap gap-x-6 gap-y-3 [animation-delay:240ms]" aria-label="Platforms you can post on">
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

      <section aria-label="Clips from the network" className="pb-20 pt-4">
        <ReelStrip reels={reels} />
      </section>

      <section id="how" className="scroll-mt-24 border-t border-line py-20 sm:py-24">
        <Container>
          <h2 className="display max-w-2xl text-[clamp(2rem,4.5vw,3.2rem)] text-balance">From Discord to paid in four steps</h2>
          <div className="mt-12">
            <StepsPlayer />
          </div>
        </Container>
      </section>

      <Suspense fallback={null}>
        <LiveNow />
      </Suspense>

      <section id="pay" className="scroll-mt-24 border-t border-line py-20 sm:py-24">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display max-w-2xl text-[clamp(2rem,4.5vw,3.2rem)] text-balance">Work out what you could make</h2>
            <p className="max-w-sm text-mute">Move the sliders. Pay is approved views times the campaign&apos;s rate.</p>
          </div>
          <div className="mt-10">
            <PayCalculator />
          </div>
        </Container>
      </section>

      <section id="questions" className="scroll-mt-24 border-t border-line py-20">
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <h2 className="display text-[clamp(2rem,4.5vw,3.2rem)] lg:col-span-4">Questions</h2>
          <div className="lg:col-span-8">
            <Accordion items={earnFaq} defaultOpen={null} />
          </div>
        </Container>
      </section>

      <section className="relative overflow-hidden border-t border-line py-24 sm:py-32">
        <div aria-hidden className="absolute left-1/2 top-full h-[60vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal/20 blur-[110px]" />
        <Container className="relative flex flex-col items-center text-center">
          <h2 className="display max-w-3xl text-[clamp(2.4rem,6vw,4.6rem)] text-balance">Your first clip can go out today.</h2>
          <p className="mt-5 max-w-lg text-lg text-mute">Campaigns, briefs and payouts all live in your dashboard once you sign in.</p>
          <div className="mt-10">
            <Cta size="lg" />
          </div>
        </Container>
      </section>
    </>
  );
}
