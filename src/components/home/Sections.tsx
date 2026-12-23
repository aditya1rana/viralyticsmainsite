import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { LiveClipperCount } from "@/components/DiscordLive";
import { Button } from "@/components/ui/Button";
import { Counter } from "@/components/ui/Counter";
import { Reveal, StaggerWords } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { SIDES } from "@/components/layout/sides";
import { ArrowLink } from "@/components/ui/Open";
import { NetworkCanvas } from "./NetworkCanvas";
import { ViewsCount } from "./ViewsCount";
import { ClippingLoop, DistributionLoop } from "@/components/visual/ServiceLoops";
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
      points: ["Hooks that hold", "Captions & subtitles", "Many variations", "Platform-specific edits"],
      // One long video, its best moments rising out as clips.
      visual: <ClippingLoop />,
    },
    {
      href: "/services/content-distribution",
      title: "Content distribution",
      body: "Your clips, posted on hundreds of clipper pages at once.",
      points: ["1,000+ clippers", "Multi-platform", "Campaign coordination", "Performance tracking"],
      // One clip, running out to a ring of clipper pages.
      visual: <DistributionLoop />,
    },
  ];
  return (
    <section className="relative border-t border-line py-16 sm:py-24 lg:py-32">
      <Container>
        <SectionHeading
          align="split"
          tc="03"
          eyebrow="What we do"
          title={
            <>
              Two services. <span className="text-mute">One goal: reach.</span>
            </>
          }
          intro="Clip it, share it, or both."
        />
        <div className="mt-10 border-t border-line-2 sm:mt-14">
          {services.map((s) => (
            <Reveal key={s.href} y={30}>
              <Link href={s.href} className="group relative isolate grid items-center gap-x-12 gap-y-8 border-b border-line py-9 sm:py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                <span
                  aria-hidden
                  className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-6 sm:-right-6"
                />
                <span className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2">
                  <h3 className="display text-balance text-[clamp(1.9rem,5.4vw,4.6rem)]">{s.title}</h3>
                  <span className="mt-4 block max-w-lg text-pretty leading-relaxed text-mute sm:text-lg">{s.body}</span>
                  <span className="mt-5 flex max-w-xl flex-wrap gap-x-7 gap-y-2.5 text-[0.95rem] text-bone/85">
                    {s.points.map((p) => (
                      <span key={p} className="inline-flex items-center gap-2.5">
                        <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal" />
                        {p}
                      </span>
                    ))}
                  </span>
                  <span className="mt-6 inline-flex items-center gap-2 font-medium text-bone transition-colors group-hover:text-ember">
                    <span className="link-u">More on {s.title.toLowerCase()}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </span>
                <div className="h-[290px] overflow-hidden sm:h-[340px]">{s.visual}</div>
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
          tc="02"
          eyebrow="Portfolio"
          title={
            <>
              Our work, <span className="text-mute">clip by clip.</span>
            </>
          }
          intro={
            <>
              Short-form posts our clippers have published for brands and creators. <span className="sm:hidden">Swipe through them, and tap a clip to play it.</span>
              <span className="max-sm:hidden">Hover or tap a clip to play it.</span>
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
                    {study.headline.label.includes("Reels") ? study.headline.label : "views"}
                    {study.asOf ? " so far" : ""}, {study.metrics.find((m) => m.label.startsWith("Clips"))?.value} clips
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
        <Reveal delay={0.1} className="mt-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-9">
          <p>
            <span className="display block text-[clamp(2.4rem,4vw,3.4rem)] leading-none text-bone">
              <Counter to={site.postsPublished} suffix="+" />
            </span>
            <span className="mt-3 block text-mute">Posts published by the network</span>
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <Button href="/work">See the full portfolio</Button>
            <ArrowLink href="/case-studies" tone="mute" className="min-h-11">
              Read the case studies
            </ArrowLink>
          </div>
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
            <Eyebrow tc="05">The network</Eyebrow>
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

        <Reveal delay={0.1} className="mt-14">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-t border-line pt-7 sm:grid-cols-3">
            {[
              { k: "Posts published by the network", v: <Counter to={site.postsPublished} suffix="+" /> },
              { k: "Accounts across our clippers", v: <Counter to={site.accounts} suffix="+" /> },
              { k: "Core platforms", v: <span>3</span>, note: "Reels · TikTok · Shorts, plus X" },
            ].map((x) => (
              <div key={x.k} className="flex flex-col-reverse justify-end last:max-sm:col-span-2">
                <dt className="mt-3 text-[0.9688rem] text-mute">
                  {x.k}
                  {x.note && <span className="block text-dim">{x.note}</span>}
                </dt>
                <dd className="display text-[clamp(2.2rem,4.4vw,3.6rem)] leading-none text-bone">{x.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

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
    { t: "Follows the brief", d: "The submission matches the campaign's content, caption and tagging rules." },
    { t: "Published where agreed", d: "Posted on an approved platform, inside the campaign window." },
    { t: "Verified at the source", d: "Views are checked against each platform's own analytics." },
    { t: "Eligible or excluded", d: "Views that can't be verified don't count toward the campaign." },
  ];
  return (
    <section className="relative border-y border-line bg-ink-2 py-16 sm:py-24 lg:py-32">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <SectionHeading
              tc="07"
              eyebrow="Performance"
              title={
                <>
                  Measured, <span className="text-signal">not promised.</span>
                </>
              }
              intro="We only count what we can verify: every clip, every view, checked at the source."
            />
            <Reveal delay={0.1}>
              <ul className="mt-8 border-t border-line">
                {checks.map((c) => (
                  <li key={c.t} className="group flex items-baseline gap-4 border-b border-line py-4">
                    <Check aria-hidden strokeWidth={3} className="h-4 w-4 shrink-0 translate-y-0.5 text-signal transition-transform duration-300 group-hover:scale-125" />
                    <p className="text-pretty">
                      <span className="block font-semibold text-bone">{c.t}</span>
                      <span className="mt-0.5 block text-mute">{c.d}</span>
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
          tc="08"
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
                  <span className="mt-1 block text-sm text-dim">We clip: {a.source.slice(0, 3).join(", ").toLowerCase()}</span>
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

/* ─────────────── Why Viralytics ─────────────── */
export function DifferentiatorsSection() {
  const items = [
    { t: "A large clipping network", d: "1,000+ clippers and 4,000+ accounts ready to take part in distributed campaigns." },
    { t: "Multi-platform distribution", d: "Instagram Reels, TikTok and YouTube Shorts in a single campaign, with X when relevant." },
    { t: "Scalable production", d: "One long-form video becomes many short-form pieces, each with its own shot at an audience." },
    { t: "Flexible structures", d: "Reposting, creative clipping or end-to-end, chosen for each campaign, or combined." },
    { t: "Creator-powered marketing", d: "Real pages and real audiences, instead of depending entirely on paid ad slots." },
    { t: "Performance-focused", d: "Built around measurable distribution and verified eligible views, not promises." },
  ];
  return (
    <section className="border-t border-line py-16 sm:py-24 lg:py-32">
      <Container>
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-12">
          <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
            <SectionHeading
              tc="09"
              eyebrow="Why Viralytics"
              title={
                <>
                  Not an ad agency. <span className="text-signal">A distribution engine.</span>
                </>
              }
              intro="Six reasons brands and creators put their content through our network."
            />
          </div>
          <ol className="border-t border-line-2 lg:col-span-7">
            {items.map((x, i) => (
              <Reveal as="li" key={x.t} y={20} className="group grid grid-cols-[44px_minmax(0,1fr)] gap-x-4 border-b border-line py-6 sm:grid-cols-[72px_minmax(0,1fr)] sm:py-8">
                <span aria-hidden className="display pt-1 text-base text-dim transition-colors duration-300 group-hover:text-signal">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1.5">
                  <h3 className="wide text-[clamp(1.3rem,2.2vw,1.75rem)] font-bold leading-tight">{x.t}</h3>
                  <span className="mt-2 block max-w-xl text-pretty leading-relaxed text-mute">{x.d}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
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
        <div aria-hidden className="glow absolute -bottom-40 -right-20 h-[420px] w-[420px]" style={{ "--glow": "rgb(255 196 107 / 0.6)", "--soft": "100px" } as CSSProperties} />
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
