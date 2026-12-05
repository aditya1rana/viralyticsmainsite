import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { getCaseStudy, publishedCaseStudies } from "@/content/caseStudies";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return publishedCaseStudies.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/case-studies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = getCaseStudy(slug);
  if (!s) return {};
  return {
    title: `${s.client} case study`,
    description: `${s.summary} ${s.metrics.map((m) => `${m.value} ${m.label}`).join(" · ")}`,
    alternates: { canonical: `/case-studies/${s.slug}` },
  };
}

export default async function CaseStudyPage({ params }: PageProps<"/case-studies/[slug]">) {
  const { slug } = await params;
  const s = getCaseStudy(slug);
  if (!s) notFound();

  const facts: { label: string; value?: string }[] = [
    { label: "Client", value: s.client },
    { label: "Category", value: s.category },
    { label: "Platforms", value: s.platforms.join(", ") },
    { label: "Videos", value: s.videos ? `${s.videos} tracked` : undefined },
  ];

  return (
    <>
      <PageHero
        eyebrow="Case study"
        tc="CS"
        title={s.title}
        intro={s.summary}
        crumbs={[
          { label: "Case studies", href: "/case-studies" },
          { label: s.client, href: `/case-studies/${s.slug}` },
        ]}
      />

      <section className="py-20 sm:py-28">
        <Container>
          <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">
            {s.metrics.map((m, i) => (
              <Reveal key={m.label} delay={i * 0.08} className="bg-panel">
                <div className="relative overflow-hidden p-8 sm:p-12">
                  {i === 0 && <div aria-hidden className="absolute -left-10 -top-10 h-56 w-56 rounded-full bg-signal/20 blur-[80px]" />}
                  <p className="display relative text-[clamp(4rem,11vw,8.5rem)] leading-[0.85]">{m.value}</p>
                  <p className="label relative mt-5 text-mute">{m.label}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <dl className="divide-y divide-line rounded-3xl border border-line bg-panel">
                {facts
                  .filter((f) => f.value)
                  .map((f) => (
                    <div key={f.label} className="flex items-center justify-between gap-6 px-6 py-4">
                      <dt className="label text-dim">{f.label}</dt>
                      <dd className="text-right text-bone">{f.value}</dd>
                    </div>
                  ))}
              </dl>
            </Reveal>
            <Reveal delay={0.1} className="prose-vx lg:col-span-7 lg:col-start-6">
              {s.objective && (
                <>
                  <h2 className="!mt-0">Objective</h2>
                  <p>{s.objective}</p>
                </>
              )}
              {s.approach && (
                <>
                  <h2>Content approach</h2>
                  <p>{s.approach}</p>
                </>
              )}
              <h2 className={s.objective || s.approach ? "" : "!mt-0"}>Results</h2>
              <ul>
                {s.metrics.map((m) => (
                  <li key={m.label}>
                    <strong>{m.value}</strong> {m.label}
                  </li>
                ))}
              </ul>
              <p>
                Figures reflect views tracked across the campaign&apos;s published videos on{" "}
                {s.platforms.join(", ")}.
              </p>
            </Reveal>
          </div>

          {s.screenshots && s.screenshots.length > 0 && (
            <div className="mt-16">
              <h2 className="label text-dim">Performance screenshots</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {s.screenshots.map((img) => (
                  <div key={img.src} className="relative aspect-[9/16] overflow-hidden rounded-2xl border border-line">
                    <Image src={img.src} alt={img.alt} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-16 border-t border-line pt-8">
            <Link href="/case-studies" className="inline-flex items-center gap-2 text-mute hover:text-bone">
              <ArrowLeft className="h-4 w-4" /> All case studies
            </Link>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
