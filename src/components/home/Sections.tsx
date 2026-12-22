import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { LiveClipperCount } from "@/components/DiscordLive";
import { Button } from "@/components/ui/Button";
import { Reveal, StaggerWords } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { SIDES } from "@/components/layout/sides";
import { ClipFan } from "@/components/reels/ClipFan";
import { ArrowLink } from "@/components/ui/Open";
import { NetworkCanvas } from "./NetworkCanvas";
import { ViewsCount } from "./ViewsCount";
import { TrackerDemo } from "@/components/visual/TrackerDemo";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { publishedCaseStudies } from "@/content/caseStudies";
import { reels } from "@/content/reels";
import { solutions } from "@/content/solutions";
import { site } from "@/lib/site";

/* ─────────────── Services overview ─────────────── */
export function ServicesOverview() {
  const services = [
    {
      href: "/services/short-form-clipping",
      title: "Short-form clipping",
      body: "Long videos, cut into short clips made for Reels, TikTok and Shorts.",
      // Different clips, cut from different videos.
      fan: [reels[2], reels[3], reels[5]].map((reel) => ({ reel, platform: undefined })),
    },
    {
      href: "/services/content-distribution",
      title: "Content distribution",
      body: "Your clips, posted on hundreds of clipper pages at once.",
      // One clip, posted in three places.
      fan: (["instagram", "tiktok", "shorts"] as const).map((platform) => ({ reel: reels[1], platform })),
    },
  ];
  return (
    <section className="relative border-t border-line py-16 sm:py-24 lg:py-32">
      <Container>
        <SectionHeading
          tc="02"
          eyebrow="What we do"
          title={
            <>
              Clip it, post it, <span className="text-signal">or both.</span>
            </>
          }
        />
        <div className="mt-10 border-t border-line-2 sm:mt-14">
          {services.map((s) => (
            <Reveal key={s.href} y={30}>
              <Link href={s.href} className="group relative isolate grid grid-cols-[1fr_auto] items-center gap-x-6 border-b border-line py-9 sm:py-12">
                <span
                  aria-hidden
                  className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-6 sm:-right-6"
                />
                <span className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2">
                  <h3 className="display text-balance text-[clamp(1.9rem,5.4vw,4.6rem)]">{s.title}</h3>
                  <span className="mt-4 block max-w-lg text-pretty leading-relaxed text-mute sm:text-lg">{s.body}</span>
                  <span className="mt-5 inline-flex items-center gap-2 font-medium text-bone transition-colors group-hover:text-ember">
                    <span className="link-u">See how</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </span>
                <ClipFan items={s.fan} />
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ─────────────── Work and results ─────────────── */
export function WorkSection() {
  return (
    <section id="portfolio" className="border-t border-line py-16 sm:py-24 lg:py-32">
      <Container>
        <SectionHeading
          align="split"
          tc="01"
          eyebrow="Our work"
          title={
            <>
              Real clips. <span className="text-mute">Real views.</span>
            </>
          }
          intro={
            <>
              Posted by our clippers for brands and creators. <span className="sm:hidden">Swipe through them.</span>
              <span className="max-sm:hidden">Hover or tap one to play it.</span>
            </>
          }
        />
        <Reveal delay={0.1} y={30} className="mt-10 sm:mt-14">
          <PortfolioGrid reels={reels} rail />
        </Reveal>
        <ul className="mt-10 border-t border-line-2 sm:mt-16">
          {publishedCaseStudies.map((study) => (
            <Reveal as="li" key={study.slug} className="border-b border-line">
              <Link
                href={`/case-studies/${study.slug}`}
                className="group relative isolate grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-6 sm:py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto]"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 bg-signal transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-6 sm:-right-6"
                />
                <span className="display text-[clamp(3.6rem,11vw,9rem)] leading-[0.85] transition-[color,translate] duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2 group-hover:text-ink">
                  <ViewsCount value={study.headline.value} />
                </span>
                <span className="col-span-2 row-start-2 transition-colors duration-300 group-hover:text-ink lg:col-span-1 lg:col-start-2 lg:row-start-1">
                  <span className="wide flex items-center gap-2.5 text-xl font-bold sm:text-2xl">
                    {study.client}
                    {study.asOf && (
                      <span className="label inline-flex items-center gap-1.5 text-go transition-colors group-hover:text-ink">
                        <span className="rec-dot green" aria-hidden /> Live
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-mute transition-colors duration-300 group-hover:text-ink/75">
                    views{study.asOf ? " so far" : ""}, {study.metrics.find((m) => m.label.startsWith("Clips"))?.value} clips
                    {study.metrics.some((m) => m.label === "Clippers") && `, ${study.metrics.find((m) => m.label === "Clippers")?.value} clippers`}
                  </span>
                </span>
                <span className="col-start-2 row-start-1 grid h-11 w-11 place-items-center text-dim transition-all duration-300 group-hover:rotate-45 group-hover:text-ink lg:col-start-3">
                  <ArrowUpRight className="h-7 w-7" />
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
        <Reveal delay={0.1} className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Button href="/case-studies">Read the case studies</Button>
          <ArrowLink href="/work" tone="mute" className="min-h-11">
            See the full portfolio
          </ArrowLink>
        </Reveal>
      </Container>
    </section>
  );
}

/* ─────────────── Network ─────────────── */
export function NetworkSection() {
  return (
    <section className="relative overflow-hidden border-y border-line bg-ink-2 py-16 sm:py-24 lg:py-32">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-7">
            <Eyebrow tc="04">The network</Eyebrow>
            <p className="display mt-8 whitespace-nowrap text-[clamp(4.2rem,15vw,10rem)] leading-[0.8] text-bone">
              <LiveClipperCount />
            </p>
            <p className="display mt-5 text-[clamp(1.5rem,2.8vw,2.2rem)] text-signal">clippers in our Discord, right now.</p>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9">
            <p className="text-pretty text-lg leading-relaxed text-mute">
              One video becomes many clips, posted on pages with audiences of their own.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={site.bookingUrl}>Put the network to work</Button>
              <Button href="/earn" variant="ghost" arrow={false} transitionTypes={[SIDES.clippers.swipe]}>
                Join as a clipper
              </Button>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="mt-14">
          <div className="relative border-t border-line">
            <div className="flex items-center justify-between py-4">
              <span className="label flex items-center gap-2 text-mute">
                <span className="rec-dot" aria-hidden /> How your content travels
              </span>
              <span className="label hidden text-dim sm:inline">Your videos → clippers → clips → new audiences</span>
            </div>
            <div className="relative h-[430px] sm:h-[460px] lg:h-[520px]">
              <NetworkCanvas />
              <div className="pointer-events-none absolute inset-0 hidden sm:block">
                <span className="label absolute left-[7%] top-[calc(50%+34px)] -translate-x-1/2 whitespace-nowrap text-bone">Your videos</span>
                <span className="label absolute left-[27%] top-[6%] -translate-x-1/2 text-bone">Clippers</span>
                <span className="label absolute left-[68%] top-[6%] -translate-x-1/2 text-bone">Clips, posted across their pages</span>
                <span className="label absolute bottom-[6%] right-[4%] text-signal">→ New audiences</span>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ─────────────── Performance & verification ─────────────── */
export function PerformanceSection() {
  const checks = [
    { t: "Follows the brief", d: "Right content, caption and tags." },
    { t: "Posted where agreed", d: "On an approved platform, on time." },
    { t: "Checked at the source", d: "Against each platform's own analytics." },
    { t: "Or it doesn't count", d: "Views we can't verify are left out." },
  ];
  return (
    <section className="relative border-y border-line bg-ink-2 py-16 sm:py-24 lg:py-32">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <SectionHeading
              tc="06"
              eyebrow="Performance"
              title={
                <>
                  Measured, <span className="text-signal">not promised.</span>
                </>
              }
              intro="We only count the views we can verify."
            />
            <Reveal delay={0.1}>
              <ul className="mt-8 border-t border-line">
                {checks.map((c) => (
                  <li key={c.t} className="group flex items-baseline gap-4 border-b border-line py-3.5">
                    <Check aria-hidden strokeWidth={3} className="h-4 w-4 shrink-0 translate-y-0.5 text-signal transition-transform duration-300 group-hover:scale-125" />
                    <p>
                      <span className="font-semibold text-bone">{c.t}</span> <span className="text-mute">{c.d}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={0.12} className="lg:col-span-7">
            <TrackerDemo />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

/* ─────────────── Who we work with ─────────────── */
export function AudiencesSection() {
  return (
    <section className="py-16 sm:py-24 lg:py-32">
      <Container>
        <SectionHeading
          align="split"
          tc="07"
          eyebrow="Who we work with"
          title="If it's worth watching, it's worth distributing."
          intro="Pick yours to see how we'd do it."
        />
        <ol className="mt-10 border-t border-line-2 sm:mt-16">
          {solutions.map((a, i) => (
            <Reveal as="li" key={a.slug} delay={(i % 3) * 0.04} className="border-b border-line">
              <Link
                href={`/solutions/${a.slug}`}
                className="group relative grid items-center gap-x-8 gap-y-2 py-5 sm:py-7 sm:grid-cols-[56px_1fr_auto] lg:grid-cols-[72px_minmax(0,1.1fr)_minmax(0,1fr)_40px]"
              >
                <span aria-hidden className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-6 sm:-right-6" />
                <span className="display hidden text-base text-dim transition-colors group-hover:text-signal sm:block">{String(i + 1).padStart(2, "0")}</span>
                <span className="display text-[clamp(1.6rem,3vw,2.5rem)] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2">
                  {a.title}
                </span>
                <span className="text-pretty text-mute sm:col-start-2 lg:col-start-auto">
                  {a.short}
                  <span className="mt-1 hidden text-sm text-dim sm:block">We clip: {a.source.slice(0, 3).join(", ").toLowerCase()}</span>
                </span>
                <ArrowUpRight className="hidden h-6 w-6 justify-self-end text-dim transition-all duration-300 group-hover:rotate-45 group-hover:text-signal sm:block sm:col-start-3 sm:row-start-1 lg:col-start-4" />
              </Link>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ─────────────── Final CTA ─────────────── */
export function FinalCTA({
  title = "Your content has more places to go.",
  body = "Tell us what you're working with. We'll show you how far it can go.",
  cta = "Let's build your campaign",
}: {
  title?: string;
  body?: string;
  cta?: string;
}) {
  return (
    <section className="px-4 pb-24 pt-8 sm:px-6 sm:pb-32 lg:px-10">
      <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[32px] bg-signal px-6 py-20 text-ink sm:px-14 sm:py-28">
        <div aria-hidden className="absolute inset-0 opacity-[0.18] [background-image:repeating-linear-gradient(90deg,#080808_0_1px,transparent_1px_72px)]" />
        <div aria-hidden className="absolute -bottom-40 -right-20 h-[420px] w-[420px] rounded-full bg-flare/60 blur-[100px]" />
        <div className="relative grid gap-10 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-8">
            <p className="eyebrow flex items-center gap-3 text-ink/70">
              <span aria-hidden className="h-[2px] w-5 bg-ink" /> Ready to put your content in motion?
            </p>
            <h2 className="display text-balance mt-6 text-[clamp(2.6rem,7vw,6.4rem)]">
              <StaggerWords text={title} />
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4">
            <p className="text-pretty text-lg leading-relaxed text-ink/75">{body}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a
                href={site.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex h-13 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink pl-6 pr-5 font-medium text-bone transition-transform active:scale-[0.98]"
              >
                {cta}
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" />
              </a>
              <Link
                href="/contact"
                className="inline-flex h-13 items-center justify-center whitespace-nowrap rounded-full border border-ink/25 px-6 font-medium text-ink transition-colors hover:bg-ink/10"
              >
                Send an inquiry
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
