import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Counter } from "@/components/ui/Counter";
import { Reveal } from "@/components/ui/Reveal";
import { Container, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { ReelDeck } from "@/components/reels/ReelDeck";
import { LiveClipperCount } from "@/components/DiscordLive";
import { reels } from "@/content/reels";
import { publishedCaseStudies } from "@/content/caseStudies";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Reels from the network",
  description: "Real short-form posts published by Viralytics clippers across Instagram Reels, TikTok and YouTube Shorts.",
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return (
    <>
      <PageHero
        eyebrow="Reels"
        title="Real posts from real clipper pages."
        accent={["Real"]}
        intro="Every clip here was published by a Viralytics clipper on their own page."
        crumbs={[{ label: "Reels", href: "/work" }]}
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

      <section className="overflow-hidden py-20 sm:py-28">
        <Container>
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <SectionHeading
              tc="01"
              eyebrow="From the network"
              title="One clip at a time, straight from clipper pages."
              intro="Each reel plays on its own and moves to the next. All of them were published by Viralytics clippers, and cross-posted across Instagram Reels, TikTok and YouTube Shorts."
            />
            <Reveal delay={0.1} y={40}>
              <ReelDeck reels={reels} />
            </Reveal>
          </div>
        </Container>
      </section>

      {publishedCaseStudies.length > 0 && (
        <section className="border-t border-line py-20 sm:py-28">
          <Container>
            <SectionHeading tc="02" eyebrow="Campaign results" title="Tracked, video by video." />
            <div className="mt-12 grid gap-4 md:grid-cols-2">
              {publishedCaseStudies.map((s) => (
                <Link
                  key={s.slug}
                  href={`/case-studies/${s.slug}`}
                  className="group flex items-end justify-between gap-6 rounded-3xl border border-line bg-panel p-8 hover:border-signal/50"
                >
                  <span>
                    <span className="display block text-[clamp(2.6rem,5vw,4rem)] leading-none group-hover:text-signal">{s.headline.value}</span>
                    <span className="mt-3 block text-mute">
                      {s.metrics.map((m) => `${m.value} ${m.label.toLowerCase()}`).join(" · ")} · {s.client}
                    </span>
                  </span>
                  <ArrowUpRight className="h-6 w-6 shrink-0 text-dim transition-all group-hover:rotate-45 group-hover:text-signal" />
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      <FinalCTA />
    </>
  );
}
