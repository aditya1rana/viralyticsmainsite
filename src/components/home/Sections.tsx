import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { LiveClipperCount } from "@/components/DiscordLive";
import { Button } from "@/components/ui/Button";
import { Counter } from "@/components/ui/Counter";
import { Reveal, StaggerWords } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { NetworkCanvas } from "./NetworkCanvas";
import { TrackerDemo } from "@/components/visual/TrackerDemo";
import { ClippingLoop, DistributionLoop } from "@/components/visual/ServiceLoops";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { publishedCaseStudies } from "@/content/caseStudies";
import { reels } from "@/content/reels";
import { solutions } from "@/content/solutions";
import { site } from "@/lib/site";

/* ─────────────── Services overview ─────────────── */
export function ServicesOverview() {
  const services = [
    {
      n: "01",
      href: "/services/short-form-clipping",
      title: "Short-form clipping",
      body: "Podcasts, interviews, YouTube videos and raw footage, cut into short-form clips built for Reels, TikTok and Shorts.",
      points: ["Hooks that hold", "Captions & subtitles", "Many variations", "Platform-specific edits"],
      visual: <ClippingLoop />,
    },
    {
      n: "02",
      href: "/services/content-distribution",
      title: "Content distribution",
      body: "Your clips go out across a network of independent clipper pages — many audiences, multiple platforms, at once.",
      points: ["1,000+ clippers", "Multi-platform", "Campaign coordination", "Performance tracking"],
      visual: <DistributionLoop />,
    },
  ];
  return (
    <section className="relative border-t border-line py-24 sm:py-32">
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
          intro="Clip it, distribute it, or both. Every Viralytics campaign is built from these two capabilities and shaped around what your content needs."
        />
        <div className="mt-16 grid gap-16 border-t border-line pt-12 lg:grid-cols-2 lg:gap-0 lg:pt-14">
          {services.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1} y={30} className={i ? "lg:border-l lg:border-line lg:pl-12" : "lg:pr-12"}>
              <Link href={s.href} className="group block">
                <div className="relative h-[340px] overflow-hidden rounded-2xl bg-panel">
                  <div className="h-full transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.02]">{s.visual}</div>
                </div>
                <div className="mt-9 flex items-baseline gap-4">
                  <span className="display text-sm text-signal">{s.n}</span>
                  <h3 className="display text-[clamp(1.8rem,2.8vw,2.5rem)]">
                    <span className="bg-[linear-gradient(var(--signal),var(--signal))] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-500 ease-[var(--ease-out-expo)] group-hover:bg-[length:100%_2px]">
                      {s.title}
                    </span>
                  </h3>
                </div>
                <p className="mt-4 max-w-lg text-pretty leading-relaxed text-mute">{s.body}</p>
                <ul className="mt-7 grid grid-cols-2 gap-x-6 border-t border-line">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-center gap-2.5 border-b border-line py-3 text-[0.95rem] text-bone/85">
                      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal" />
                      {p}
                    </li>
                  ))}
                </ul>
                <span className="mt-7 inline-flex items-center gap-2 font-medium text-bone transition-colors group-hover:text-ember">
                  More on {s.title.toLowerCase()}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ─────────────── Portfolio ─────────────── */
export function PortfolioSection() {
  const study = publishedCaseStudies[0];
  return (
    <section id="portfolio" className="border-t border-line py-24 sm:py-32">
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
          intro="Short-form posts our clippers have published for brands and creators. Hover or tap a clip to play it."
        />
        <Reveal delay={0.1} y={30} className="mt-14">
          <PortfolioGrid reels={reels} />
        </Reveal>
        <Reveal delay={0.15} className="mt-12 grid gap-y-2 border-t border-line sm:grid-cols-2 lg:grid-cols-12 lg:items-center lg:gap-x-10">
          {study && (
            <Link href={`/case-studies/${study.slug}`} className="group flex flex-col gap-3 border-b border-line py-6 lg:col-span-5 lg:border-b-0">
              <span className="display text-[clamp(2.4rem,4vw,3.4rem)] leading-none text-bone transition-colors group-hover:text-signal">
                {study.headline.value}
              </span>
              <span className="flex items-center justify-between gap-4 text-mute">
                <span>
                  {study.headline.label} for {study.client}
                  {study.videos ? `, from ${study.videos} clips` : ""}
                </span>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-dim transition-all duration-300 group-hover:rotate-45 group-hover:text-signal" />
              </span>
            </Link>
          )}
          <div className="flex flex-col gap-3 border-b border-line py-6 sm:border-l sm:pl-8 lg:col-span-4 lg:border-b-0">
            <span className="display text-[clamp(2.4rem,4vw,3.4rem)] leading-none text-bone">
              <Counter to={site.postsPublished} suffix="+" />
            </span>
            <span className="text-mute">Posts published by the network</span>
          </div>
          <div className="py-6 sm:col-span-2 lg:col-span-3 lg:justify-self-end">
            <Button href="/work">See the full portfolio</Button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ─────────────── Network ─────────────── */
export function NetworkSection() {
  return (
    <section className="relative overflow-hidden border-y border-line bg-ink-2 py-24 sm:py-32">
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
              One original video becomes many clips. Those clips travel through a creator-powered network and land on
              pages with audiences of their own — at a scale a single account can&apos;t reach.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={site.bookingUrl}>Put the network to work</Button>
              <Button href="/clippers" variant="ghost" arrow={false}>
                Join as a clipper
              </Button>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="mt-14">
          <dl className="grid grid-cols-1 border-y border-line sm:grid-cols-3">
            {[
              { k: "Posts published by the network", v: <Counter to={site.postsPublished} suffix="+" /> },
              { k: "Accounts across our clippers", v: <Counter to={site.accounts} suffix="+" /> },
              { k: "Core platforms", v: <span>3</span>, note: "Reels · TikTok · Shorts, plus X" },
            ].map((x, i) => (
              <div key={x.k} className={`py-7 ${i ? "border-t border-line sm:border-l sm:border-t-0 sm:pl-8" : ""}`}>
                <dd className="display text-[clamp(2.4rem,4.4vw,3.6rem)] leading-none text-bone">{x.v}</dd>
                <dt className="label mt-3 text-mute">
                  {x.k}
                  {x.note && <span className="block text-dim">{x.note}</span>}
                </dt>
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
            <div className="relative h-[520px] sm:h-[460px] lg:h-[520px]">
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
    <section className="relative border-y border-line bg-ink-2 py-24 sm:py-32">
      <Container>
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              tc="07"
              eyebrow="Performance"
              title={
                <>
                  Measured, <span className="text-signal">not promised.</span>
                </>
              }
              intro="Campaigns are structured around measurable distribution. Depending on the model, we evaluate eligible views, published submissions, platform distribution and engagement — tracked through campaign dashboards and review workflows."
            />
            <Reveal delay={0.1}>
              <ul className="mt-10 space-y-5">
                {checks.map((c, i) => (
                  <li key={c.t} className="flex gap-4">
                    <span className="display mt-0.5 text-sm text-signal">0{i + 1}</span>
                    <div>
                      <p className="font-semibold text-bone">{c.t}</p>
                      <p className="mt-1 text-pretty text-mute">{c.d}</p>
                    </div>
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
    <section className="py-24 sm:py-32">
      <Container>
        <SectionHeading
          align="split"
          tc="08"
          eyebrow="Who we work with"
          title="If it's worth watching, it's worth distributing."
          intro="Viralytics works with anyone who has content and wants it to travel further — from brands to independent creators. Pick yours to see how we'd approach it."
        />
        <ol className="mt-16 border-t border-line-2">
          {solutions.map((a, i) => (
            <Reveal as="li" key={a.slug} delay={(i % 3) * 0.04} className="border-b border-line">
              <Link
                href={`/solutions/${a.slug}`}
                className="group relative grid items-center gap-x-8 gap-y-2 py-7 sm:grid-cols-[56px_1fr_auto] lg:grid-cols-[72px_minmax(0,1.1fr)_minmax(0,1fr)_40px]"
              >
                <span aria-hidden className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-6 sm:-right-6" />
                <span className="display text-base text-dim transition-colors group-hover:text-signal">{String(i + 1).padStart(2, "0")}</span>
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

/* ─────────────── Differentiators ─────────────── */
export function DifferentiatorsSection() {
  const items = [
    { t: "A large clipping network", d: "1,000+ clippers and 4,000+ accounts ready to take part in distributed campaigns." },
    { t: "Multi-platform distribution", d: "Instagram Reels, TikTok and YouTube Shorts in a single campaign, with X when relevant." },
    { t: "Scalable production", d: "One long-form video becomes many short-form pieces, each with its own shot at an audience." },
    { t: "Flexible structures", d: "Reposting, creative clipping or end-to-end — chosen for each campaign, or combined." },
    { t: "Creator-powered marketing", d: "Real pages and real audiences, instead of depending entirely on paid ad slots." },
    { t: "Performance-focused", d: "Built around measurable distribution and verified eligible views, not promises." },
  ];
  return (
    <section className="border-t border-line py-24 sm:py-32">
      <Container>
        <SectionHeading
          align="split"
          tc="09"
          eyebrow="Why Viralytics"
          title="Not an ad agency. A distribution engine."
          intro="Six reasons brands and creators put their content through our network."
        />
        <div className="mt-16 grid border-t border-line-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((x, i) => (
            <Reveal
              key={x.t}
              delay={(i % 3) * 0.05}
              className={`border-b border-line py-9 sm:pr-8 ${i % 2 ? "sm:border-l sm:pl-8" : ""} ${i % 3 ? "lg:border-l lg:pl-8" : "lg:border-l-0 lg:pl-0"}`}
            >
              <p className="display text-[2.6rem] leading-none text-transparent [-webkit-text-stroke:1.2px_var(--signal)]">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="wide mt-8 text-[1.5rem] font-bold">{x.t}</h3>
              <p className="mt-3 max-w-sm text-pretty leading-relaxed text-mute">{x.d}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ─────────────── Final CTA ─────────────── */
export function FinalCTA({
  title = "Your content has more places to go.",
  body = "Tell us what you're working with. We'll show you how it could travel — which campaign model fits, which platforms to run and what to measure.",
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
