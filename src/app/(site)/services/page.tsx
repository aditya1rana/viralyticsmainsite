import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { ProcessTimeline } from "@/components/home/ProcessTimeline";
import { FinalCTA } from "@/components/home/Sections";
import { CutVisual, FanVisual, PipelineVisual, VariantsVisual } from "@/components/visual/ServiceVisuals";
import { site } from "@/lib/site";
import { services } from "@/content/services";

const visuals = { cut: <CutVisual />, fan: <FanVisual />, variants: <VariantsVisual />, pipeline: <PipelineVisual /> };

export const metadata: Metadata = {
  title: "Services",
  description:
    "Short-form content clipping, reposting and distribution, creative clipping and end-to-end campaigns — delivered through a network of 1,000+ clippers.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        tc="SVC"
        title="Clip it. Distribute it. Scale it."
        accent={["Scale", "it."]}
        intro={`Short-form clipping and creator-powered distribution, delivered through a network of ${site.clippersLabel} clippers on Instagram Reels, TikTok and YouTube Shorts.`}
        crumbs={[{ label: "Services", href: "/services" }]}
        actions={
          <>
            <Button href={site.bookingUrl} size="lg">
              Book a strategy call
            </Button>
            <Button href="/campaigns" variant="ghost" size="lg" arrow={false}>
              Compare campaign models
            </Button>
          </>
        }
      />

      {/* Index */}
      <Container className="py-10">
        <nav aria-label="Service pages" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <Link
              key={s.id}
              href={s.href}
              className="group flex items-center justify-between rounded-2xl border border-line bg-panel px-5 py-4 transition-colors hover:border-line-2"
            >
              <span className="flex items-center gap-3">
                <span className="label text-signal">{s.n}</span>
                <span className="text-[0.95rem] text-bone">{s.title}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-dim transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </nav>
      </Container>

      {services.map((s, i) => (
        <section key={s.id} id={s.id} className="scroll-mt-24 border-t border-line py-20 sm:py-28">
          <Container>
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className={`lg:col-span-6 ${i % 2 ? "lg:order-2 lg:col-start-7" : ""}`}>
                <Reveal>
                  <Eyebrow tc={s.n}>Service</Eyebrow>
                  <h2 className="display text-balance mt-6 text-[clamp(2rem,4.4vw,3.6rem)]">{s.title}</h2>
                  <p className="wide mt-5 text-xl font-semibold text-signal">{s.lead}</p>
                  <p className="mt-5 text-pretty leading-relaxed text-mute">{s.body}</p>
                </Reveal>
                <Reveal delay={0.08} className="mt-10 grid gap-8 sm:grid-cols-2">
                  <div>
                    <h3 className="label text-dim">What you get</h3>
                    <ul className="mt-4 space-y-2.5">
                      {s.get.map((g) => (
                        <li key={g} className="flex items-start gap-3 text-[0.95rem] text-bone/90">
                          <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-signal" />
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="label text-dim">Workflow</h3>
                    <ol className="mt-4 space-y-2.5">
                      {s.workflow.map((w, k) => (
                        <li key={w} className="flex items-start gap-3 text-[0.95rem] text-bone/90">
                          <span className="label mt-0.5 text-signal">0{k + 1}</span>
                          {w}
                        </li>
                      ))}
                    </ol>
                  </div>
                </Reveal>
                <Reveal delay={0.12} className="mt-8">
                  <h3 className="label text-dim">Suitable for</h3>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {s.forWho.map((f) => (
                      <span key={f} className="rounded-full border border-line-2 px-3 py-1.5 text-sm text-mute">
                        {f}
                      </span>
                    ))}
                  </div>
                  <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
                    <Link href={s.href} className="group inline-flex items-center gap-2 text-bone hover:text-ember">
                      Full page: {s.title.toLowerCase()}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                    {s.link && s.link.href !== s.href && (
                      <Link href={s.link.href} className="group inline-flex items-center gap-2 text-mute hover:text-bone">
                        {s.link.label}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    )}
                  </div>
                </Reveal>
              </div>
              <Reveal delay={0.1} className={`lg:col-span-5 ${i % 2 ? "lg:order-1 lg:col-start-1" : "lg:col-start-8"}`}>
                {visuals[s.visual]}
              </Reveal>
            </div>
          </Container>
        </section>
      ))}

      <section className="border-t border-line bg-ink-2 py-24 sm:py-32">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
              <SectionHeading tc="PRC" eyebrow="Process" title="How every engagement runs." />
            </div>
            <div className="lg:col-span-8">
              <ProcessTimeline />
            </div>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
