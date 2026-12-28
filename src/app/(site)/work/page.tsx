import { PageHero } from "@/components/ui/PageHero";
import { Counter } from "@/components/ui/Counter";
import { Reveal } from "@/components/ui/Reveal";
import { Container, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { CaseStudyRow } from "@/components/reels/CaseStudyRow";
import { LiveClipperCount } from "@/components/DiscordLive";
import { reels } from "@/content/reels";
import { publishedCaseStudies } from "@/content/caseStudies";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Clipping portfolio: real clips we've run",
  description: "Real clips from Viralytics campaigns, posted by our clippers on their own Instagram Reels, TikTok and YouTube Shorts pages.",
  path: "/work",
});

export default function WorkPage() {
  return (
    <>
      <PageHero
        eyebrow="Portfolio"
        title="Real posts from real clipper pages."
        accent={["Real"]}
        intro="Every clip here was published by a Viralytics clipper on their own page. Hover or tap one to play it."
        crumbs={[{ label: "Portfolio", href: "/work" }]}
      />

      <section className="border-b border-line">
        <Container>
          <dl className="grid grid-cols-1 sm:grid-cols-3">
            {[
              { k: "Posts published", v: <Counter to={site.postsPublished} suffix="+" /> },
              { k: "Accounts across our clippers", v: <Counter to={site.accounts} suffix="+" /> },
              { k: "Clippers in our Discord · live", v: <LiveClipperCount /> },
            ].map((x, i) => (
              <div key={x.k} className={`py-10 ${i ? "border-t border-line sm:border-l sm:border-t-0 sm:pl-10" : ""}`}>
                <dd className="display text-[clamp(2.6rem,5vw,4rem)] leading-none">{x.v}</dd>
                <dt className="label mt-3 text-mute">{x.k}</dt>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <SectionHeading
            align="split"
            tc="01"
            eyebrow="From the network"
            title="Clips we've put in the feed."
            intro="Published by Viralytics clippers and cross-posted across Instagram Reels, TikTok and YouTube Shorts."
          />
          <Reveal delay={0.1} y={30} className="mt-14">
            <PortfolioGrid reels={reels} />
          </Reveal>
        </Container>
      </section>

      {publishedCaseStudies.length > 0 && (
        <section className="border-t border-line py-14 sm:py-20 lg:py-28">
          <Container>
            <SectionHeading tc="02" eyebrow="Campaign results" title="Tracked, video by video." />
            <div className="mt-12 border-t border-line-2">
              {publishedCaseStudies.map((s, i) => (
                <Reveal key={s.slug} delay={i * 0.06}>
                  <CaseStudyRow study={s} />
                </Reveal>
              ))}
            </div>
          </Container>
        </section>
      )}

      <FinalCTA />
    </>
  );
}
