import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { Manifesto } from "@/components/home/Manifesto";
import { FinalCTA } from "@/components/home/Sections";
import { DiscordLive, LiveClipperCount } from "@/components/DiscordLive";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "About Viralytics, the clipping agency",
  description: "Viralytics is a clipping agency founded by Aditya and Parampreet. 1,000+ clippers, 50,000+ posts published and 4,000+ accounts on TikTok, Reels and Shorts.",
  path: "/about",
  absolute: true,
});

const principles = [
  {
    t: "Distribution over one-off posting",
    d: "Content deserves to be repurposed and given multiple opportunities to reach the right audience, not uploaded once and forgotten.",
  },
  {
    t: "Creator-powered, not ad-dependent",
    d: "We leverage a distributed network of content creators rather than depending entirely on traditional advertising.",
  },
  {
    t: "Honest about results",
    d: "We structure campaigns around measurable distribution and verified eligible views. We don't promise virality.",
  },
  {
    t: "Built around your brand",
    d: "From fully approved reposts to open creative briefs, you choose how much control you keep.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Viralytics"
        tc="ABT"
        title="We help content travel further."
        accent={["further."]}
        intro="Viralytics is a creator-powered clipping agency. We cut long videos into short clips and distribute them, to help brands, creators, businesses, artists, podcasters and startups expand their online presence."
        crumbs={[{ label: "About", href: "/about" }]}
      />

      <section className="py-16 sm:py-24 lg:py-32">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-3">
              <Eyebrow tc="01">Why we started</Eyebrow>
            </Reveal>
            <div className="lg:col-span-9">
              <Manifesto
                text="Great videos get watched once, on one channel, by people who already follow. We built Viralytics to make large-scale short-form distribution accessible and effective for everyone else."
                accent={["once,", "one", "channel,"]}
              />
            </div>
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-16 sm:py-24 lg:py-32">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <Reveal>
              <Eyebrow tc="02">Our mission</Eyebrow>
              <h2 className="display text-balance mt-6 text-[clamp(2rem,4vw,3.4rem)]">
                Connect great content with the network that can carry it.
              </h2>
            </Reveal>
            <Reveal delay={0.1} className="space-y-6 text-lg leading-relaxed text-mute">
              <p className="text-pretty">
                We turn long-form videos, podcasts, interviews, promotional content and raw footage into engaging
                short-form videos, then distribute them through our network of {site.clippersLabel} clippers across
                Instagram Reels, TikTok and YouTube Shorts.
              </p>
              <p className="text-pretty">
                The goal is simple: help content reach wider audiences, generate more visibility, increase brand
                awareness and create real opportunities for organic audience growth.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-24 lg:py-32">
        <Container>
          <SectionHeading tc="03" eyebrow="Our approach" title="How we think about distribution." />
          <div className="mt-16 grid gap-x-14 gap-y-14 sm:grid-cols-2">
            {principles.map((p, i) => (
              <Reveal key={p.t} delay={(i % 2) * 0.08} className="group relative pt-8">
                <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line-2" />
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-signal transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100"
                />
                <p className="display text-[2.4rem] leading-none text-transparent transition-colors duration-300 [-webkit-text-stroke:1.2px_var(--signal)] group-hover:text-signal">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="wide mt-7 text-2xl font-bold tracking-[-0.02em]">{p.t}</h3>
                <p className="mt-3 max-w-lg text-pretty leading-relaxed text-mute">{p.d}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-16 sm:py-24 lg:py-32">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <Reveal className="lg:col-span-6">
              <Eyebrow tc="04">Our network</Eyebrow>
              <p className="display mt-8 text-[clamp(4.5rem,13vw,10rem)] leading-[0.8]">
                <LiveClipperCount />
              </p>
              <p className="display mt-3 text-2xl text-signal">clippers in our Discord, live.</p>
              <p className="mt-6 text-mute">
                <span className="text-bone">{site.postsPublishedLabel}</span> posts published ·{" "}
                <span className="text-bone">{site.accountsLabel}</span> accounts across the network
              </p>
            </Reveal>
            <Reveal delay={0.1} className="lg:col-span-6">
              <p className="text-pretty text-lg leading-relaxed text-mute">
                Our creator-powered network is the core of what we do. Clippers run their own pages, each with an
                audience of its own, and take part in campaigns through our Discord community — where briefs,
                guidelines and updates are shared.
              </p>
              <p className="mt-6 text-sm text-mute">
                <DiscordLive variant="inline" />
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button href={site.discordUrl} variant="ghost">
                  Visit the Discord
                </Button>
                <Button href="/earn" variant="ghost" arrow={false}>
                  For clippers
                </Button>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-24 lg:py-32">
        <Container>
          <SectionHeading
            align="split"
            tc="05"
            eyebrow="Founders"
            title="The people behind Viralytics."
            intro="Viralytics was founded by Aditya and Parampreet around one idea: make large-scale short-form content distribution accessible and effective."
          />
          <div className="mt-16 grid gap-x-14 gap-y-10 sm:grid-cols-2">
            {site.founders.map((name, i) => (
              <Reveal key={name} delay={i * 0.08} className="group relative pt-8">
                <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line-2" />
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-signal transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100"
                />
                <div className="flex items-center gap-6">
                  <span className="display grid h-20 w-20 shrink-0 place-items-center rounded-full bg-signal text-4xl text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-105 group-hover:-rotate-6">
                    {name[0]}
                  </span>
                  <div>
                    <p className="display text-[clamp(2rem,3.4vw,2.8rem)] leading-none">{name}</p>
                    <p className="label mt-3 text-mute">Co-founder, Viralytics</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Several unrelated things are called Viralytics; people and search engines mix them up. */}
      <section className="border-t border-line py-14 sm:py-20">
        <Container>
          <div className="grid gap-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <Eyebrow tc="06">The name</Eyebrow>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-8">
              <h2 className="wide text-2xl font-bold tracking-[-0.02em] sm:text-3xl">Looking for a different Viralytics?</h2>
              <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-mute">
                We&apos;re the clipping agency at www.viralytics.online. We&apos;re not connected to Viralytics Limited, the
                Australian biotechnology company that Merck acquired in 2018, or to other apps and tools that use the name.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      <FinalCTA title="Let's put your content in motion." />
    </>
  );
}
