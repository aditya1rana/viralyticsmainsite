import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { publishedCaseStudies } from "@/content/caseStudies";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Case studies",
  description: "Campaign results from Viralytics short-form clipping and distribution campaigns.",
  alternates: { canonical: "/case-studies" },
};

export default function CaseStudiesPage() {
  return (
    <>
      <PageHero
        eyebrow="Case studies"
        tc="CS"
        title="Results, tracked video by video."
        accent={["tracked"]}
        intro="Real campaigns, real numbers. We only publish results that have been tracked and verified."
        crumbs={[{ label: "Case studies", href: "/case-studies" }]}
      />

      <section className="py-20 sm:py-28">
        <Container>
          <div className="grid gap-4 lg:grid-cols-2">
            {publishedCaseStudies.map((s, i) => (
              <Reveal key={s.slug} delay={i * 0.08}>
                <Link
                  href={`/case-studies/${s.slug}`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-panel transition-colors duration-500 hover:border-signal/50"
                >
                  <div className="relative overflow-hidden border-b border-line bg-ink p-8 sm:p-10">
                    <div aria-hidden className="grid-lines absolute inset-0 opacity-50" />
                    <div aria-hidden className="absolute -right-10 top-0 h-60 w-60 rounded-full bg-signal/20 blur-[80px]" />
                    <p className="label relative text-mute">{s.headline.label}</p>
                    <p className="display relative mt-3 text-[clamp(4rem,10vw,7.5rem)] leading-[0.85] text-bone transition-colors group-hover:text-signal">
                      {s.headline.value}
                    </p>
                  </div>
                  <div className="flex flex-1 flex-col p-8 sm:p-10">
                    <div className="flex items-center justify-between">
                      <span className="label text-signal">{s.category}</span>
                      <ArrowUpRight className="h-5 w-5 text-dim transition-all group-hover:rotate-45 group-hover:text-signal" />
                    </div>
                    <h2 className="display mt-5 text-3xl">{s.client}</h2>
                    <p className="mt-4 text-pretty leading-relaxed text-mute">{s.summary}</p>
                    <dl className="mt-auto grid grid-cols-2 gap-4 pt-8">
                      {s.metrics.map((m) => (
                        <div key={m.label} className="rounded-2xl border border-line bg-ink/60 p-4">
                          <dt className="label text-dim">{m.label}</dt>
                          <dd className="display mt-2 text-2xl">{m.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </Link>
              </Reveal>
            ))}

            <Reveal delay={0.1}>
              <a
                href={site.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full min-h-[360px] flex-col items-start justify-between rounded-3xl border border-dashed border-line-2 p-8 transition-colors hover:border-signal/50 sm:p-10"
              >
                <span className="grid h-12 w-12 place-items-center rounded-full border border-line-2 text-mute transition-colors group-hover:border-signal group-hover:bg-signal group-hover:text-ink">
                  <Plus className="h-5 w-5" />
                </span>
                <div>
                  <p className="label text-dim">More write-ups in progress</p>
                  <p className="display mt-4 text-3xl">Your campaign could be the next one here.</p>
                  <p className="mt-4 inline-flex items-center gap-2 text-bone group-hover:text-ember">
                    Book a strategy call <ArrowUpRight className="h-4 w-4" />
                  </p>
                </div>
              </a>
            </Reveal>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
