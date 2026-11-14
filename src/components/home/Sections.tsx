import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PlatformIcon, type Platform } from "@/components/brand/PlatformIcon";
import { LiveClipperCount } from "@/components/DiscordLive";
import { VelocityMarquee } from "@/components/ui/VelocityMarquee";
import { Button } from "@/components/ui/Button";
import { Counter } from "@/components/ui/Counter";
import { Reveal, StaggerWords } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { NetworkCanvas } from "./NetworkCanvas";
import { ClippingLoop, DistributionLoop } from "@/components/visual/ServiceLoops";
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
    <section className="relative py-24 sm:py-32">
      <Container>
        <SectionHeading
          align="split"
          tc="02"
          eyebrow="What we do"
          title={
            <>
              Two services. <span className="text-mute">One goal: reach.</span>
            </>
          }
          intro="Clip it, distribute it, or both. Every Viralytics campaign is built from these two capabilities and shaped around what your content needs."
        />
        <div className="mt-16 grid gap-5 lg:grid-cols-2">
          {services.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1} y={36}>
              <Link
                href={s.href}
                className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-line bg-panel transition-[border-color,transform] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:border-signal/40"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-signal/0 blur-[90px] transition-colors duration-700 group-hover:bg-signal/20"
                />
                <div className="grid-lines relative h-[280px] overflow-hidden border-b border-line bg-ink-2 sm:h-[320px]">
                  <div className="h-full transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]">{s.visual}</div>
                </div>
                <div className="relative flex flex-1 flex-col p-7 sm:p-9">
                  <div className="flex items-center justify-between">
                    <span className="display text-sm text-signal">{s.n}</span>
                    <span className="grid h-10 w-10 place-items-center rounded-full border border-line-2 text-mute transition-all duration-300 group-hover:rotate-45 group-hover:border-signal group-hover:bg-signal group-hover:text-ink">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="display mt-5 text-[clamp(1.8rem,2.8vw,2.5rem)]">{s.title}</h3>
                  <p className="mt-3 max-w-md text-pretty leading-relaxed text-mute">{s.body}</p>
                  <ul className="mt-7 flex flex-wrap gap-2">
                    {s.points.map((p) => (
                      <li key={p} className="rounded-full border border-line-2 px-3.5 py-1.5 text-sm text-bone/85">
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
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
            <Eyebrow tc="04">The network</Eyebrow>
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
          <div className="brackets relative overflow-hidden rounded-3xl border border-line bg-ink">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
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

/* ─────────────── Platforms band (scroll-velocity marquee) ─────────────── */
export function PlatformsBand() {
  const items: { icon: Platform; name: string }[] = [
    { icon: "instagram", name: "Instagram Reels" },
    { icon: "tiktok", name: "TikTok" },
    { icon: "shorts", name: "YouTube Shorts" },
    { icon: "x", name: "X" },
  ];
  return (
    <section aria-label="Platforms we distribute on" className="border-y border-line bg-ink-2 py-7 sm:py-9">
      <VelocityMarquee>
        {items.map((it) => (
          <span key={it.name} className="flex items-center gap-5 pr-14 sm:gap-7 sm:pr-20">
            <PlatformIcon name={it.icon} className="h-8 w-8 text-signal sm:h-11 sm:w-11" />
            <span className="display text-[clamp(2.2rem,5.4vw,4.6rem)] text-transparent [-webkit-text-stroke:1.3px_var(--bone)]">
              {it.name}
            </span>
          </span>
        ))}
      </VelocityMarquee>
    </section>
  );
}

/* ─────────────── Performance & verification ─────────────── */
export function PerformanceSection() {
  const rows: { p: Platform; status: string; w: number }[] = [
    { p: "instagram", status: "Approved", w: 82 },
    { p: "tiktok", status: "Approved", w: 64 },
    { p: "shorts", status: "In review", w: 38 },
    { p: "instagram", status: "Approved", w: 55 },
    { p: "tiktok", status: "Not eligible", w: 0 },
  ];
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
            <div className="overflow-hidden rounded-3xl border border-line bg-panel shadow-[0_40px_120px_-40px_rgba(255,90,31,0.25)]">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex gap-1.5" aria-hidden>
                    <span className="h-2.5 w-2.5 rounded-full bg-bone/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-bone/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-bone/15" />
                  </span>
                  <span className="label text-mute">Campaign tracker</span>
                </div>
                <span className="label rounded-full border border-line-2 px-2.5 py-1 text-dim">Illustration</span>
              </div>
              <div className="grid grid-cols-3 gap-px bg-line">
                {["Submissions", "Platforms", "Eligible views"].map((k) => (
                  <div key={k} className="bg-panel px-5 py-5">
                    <p className="label text-dim">{k}</p>
                    <div className="mt-3 h-6 w-3/5 rounded bg-bone/[0.07]" aria-hidden />
                  </div>
                ))}
              </div>
              <div className="p-5">
                <div className="label grid grid-cols-[1fr_auto] gap-4 border-b border-line pb-3 text-dim sm:grid-cols-[150px_1fr_110px]">
                  <span>Submission</span>
                  <span className="hidden sm:block">Eligible views</span>
                  <span className="text-right">Status</span>
                </div>
                <ul>
                  {rows.map((r, i) => (
                    <li key={i} className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-line py-3.5 last:border-0 sm:grid-cols-[150px_1fr_110px]">
                      <span className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-bone/[0.06] text-bone/80">
                          <PlatformIcon name={r.p} className="h-3.5 w-3.5" />
                        </span>
                        <span className="h-2 w-16 rounded-full bg-bone/10" aria-hidden />
                      </span>
                      <span className="hidden h-1.5 overflow-hidden rounded-full bg-bone/[0.06] sm:block" aria-hidden>
                        <span className="block h-full rounded-full bg-gradient-to-r from-blood to-signal" style={{ width: `${r.w}%` }} />
                      </span>
                      <span
                        className={`label justify-self-end whitespace-nowrap rounded-full px-2.5 py-1 ${
                          r.status === "Approved"
                            ? "bg-[#3ddc84]/10 text-[#3ddc84]"
                            : r.status === "In review"
                              ? "bg-flare/10 text-flare"
                              : "bg-bone/[0.06] text-dim"
                        }`}
                      >
                        {r.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="border-t border-line px-5 py-4 text-sm text-dim">
                Illustrative interface. Budgets, CPM rates, minimum views, payout caps and eligibility rules are set per
                campaign.
              </p>
            </div>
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
          tc="10"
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
