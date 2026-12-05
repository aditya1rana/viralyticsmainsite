import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { ProcessTimeline } from "@/components/home/ProcessTimeline";
import { getSolution, solutions } from "@/content/solutions";
import { getCampaign } from "@/content/campaigns";
import { site } from "@/lib/site";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return solutions.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) return {};
  return {
    title: `Clipping for ${s.title.toLowerCase()}`,
    description: `${s.headline} ${s.short}`,
    alternates: { canonical: `/solutions/${s.slug}` },
  };
}

export default async function SolutionPage({ params }: PageProps<"/solutions/[slug]">) {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) notFound();
  const idx = solutions.findIndex((x) => x.slug === s.slug);
  const next = solutions[(idx + 1) % solutions.length];

  return (
    <>
      <PageHero
        eyebrow={`For ${s.title.toLowerCase()}`}
        title={s.headline}
        intro={s.body}
        crumbs={[
          { label: "Solutions", href: "/solutions" },
          { label: s.title, href: `/solutions/${s.slug}` },
        ]}
        actions={
          <>
            <Button href={site.bookingUrl} size="lg">
              Book a strategy call
            </Button>
            <Button href="/work" variant="ghost" size="lg" arrow={false}>
              See real reels
            </Button>
          </>
        }
      />

      <section className="py-20 sm:py-28">
        <Container>
          <div className="grid gap-14 lg:grid-cols-2">
            <Reveal>
              <Eyebrow tc="01">What we clip</Eyebrow>
              <ul className="mt-8 border-t border-line">
                {s.source.map((x) => (
                  <li key={x} className="display border-b border-line py-4 text-[clamp(1.3rem,2.2vw,1.8rem)]">
                    {x}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.08}>
              <Eyebrow tc="02">What it&apos;s for</Eyebrow>
              <ul className="mt-8 border-t border-line">
                {s.goals.map((x) => (
                  <li key={x} className="display border-b border-line py-4 text-[clamp(1.3rem,2.2vw,1.8rem)] text-mute">
                    {x}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-20 sm:py-28">
        <Container>
          <SectionHeading tc="03" eyebrow="Our approach" title={`How we work with ${s.title.toLowerCase()}.`} />
          <div className="mt-14 grid border-t border-line-2 md:grid-cols-3">
            {s.approach.map((a, i) => (
              <Reveal key={a.title} delay={i * 0.06} className={`border-b border-line py-9 md:border-b-0 md:pr-8 ${i ? "md:border-l md:pl-8" : ""}`}>
                <p className="display text-[2.4rem] leading-none text-transparent [-webkit-text-stroke:1.2px_var(--signal)]">0{i + 1}</p>
                <h3 className="wide mt-6 text-xl font-bold">{a.title}</h3>
                <p className="mt-3 text-pretty text-mute">{a.body}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading tc="04" eyebrow="Recommended campaigns" title="Where we'd usually start." intro="A starting point — we'll confirm the right structure once we've seen your content." />
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {s.recommended.map((r, i) => {
              const c = getCampaign(r.model)!;
              return (
                <Reveal key={r.model} delay={i * 0.06}>
                  <Link href={`/campaigns/${c.slug}`} className="group flex h-full flex-col rounded-3xl border border-line bg-panel p-8 transition-colors hover:border-signal/50">
                    <div className="flex items-center justify-between">
                      <span className="display text-signal">Model {c.code}</span>
                      <ArrowUpRight className="h-5 w-5 text-dim transition-all group-hover:rotate-45 group-hover:text-signal" />
                    </div>
                    <h3 className="display mt-6 text-3xl">{c.name}</h3>
                    <p className="mt-4 text-pretty text-mute">{r.why}</p>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </Container>
      </section>

      <section className="border-t border-line py-20 sm:py-28">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
              <SectionHeading tc="05" eyebrow="Process" title="Six steps, every time." />
            </div>
            <div className="lg:col-span-8">
              <ProcessTimeline />
            </div>
          </div>
          <div className="mt-16 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/solutions" className="inline-flex items-center gap-2 text-mute hover:text-bone">
              <ArrowLeft className="h-4 w-4" /> All solutions
            </Link>
            <Link href={`/solutions/${next.slug}`} className="group inline-flex items-center gap-2 text-bone hover:text-ember">
              Next: {next.title}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
