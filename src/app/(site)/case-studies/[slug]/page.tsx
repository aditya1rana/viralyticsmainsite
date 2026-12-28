import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/PageHero";
import { ArrowLink } from "@/components/ui/Open";
import { HoverClip } from "@/components/reels/HoverClip";
import { reels } from "@/content/reels";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { getCaseStudy, publishedCaseStudies } from "@/content/caseStudies";
import { JsonLd, articleJsonLd } from "@/components/JsonLd";
import { pageMeta } from "@/lib/seo";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return publishedCaseStudies.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/case-studies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = getCaseStudy(slug);
  if (!s) return {};
  return pageMeta({ title: `${s.client} clipping case study`, description: s.seoDescription ?? s.summary, path: `/case-studies/${s.slug}` });
}

export default async function CaseStudyPage({ params }: PageProps<"/case-studies/[slug]">) {
  const { slug } = await params;
  const s = getCaseStudy(slug);
  if (!s) notFound();

  const reel = s.reel ? reels.find((r) => r.id === s.reel) : undefined;
  const facts: { label: string; value?: string }[] = [
    { label: "Client", value: s.client },
    { label: "Category", value: s.category },
    { label: "Platforms", value: s.platforms.join(", ") },
    { label: "Clips", value: s.videos ? s.videos.toLocaleString("en-US") : undefined },
    { label: "Period", value: s.period },
    { label: "Figures as of", value: s.asOf },
  ];

  return (
    <>
      <JsonLd data={articleJsonLd({ headline: s.title, description: s.summary, path: `/case-studies/${s.slug}` })} />
      <PageHero
        eyebrow="Case study"
        tc="CS"
        title={s.title}
        intro={s.summary}
        crumbs={[
          { label: "Case studies", href: "/case-studies" },
          { label: s.client, href: `/case-studies/${s.slug}` },
        ]}
        aside={
          reel ? (
            <div className="mx-auto w-full max-w-[300px]">
              <HoverClip reel={reel} autoPlay sizes="300px" />
            </div>
          ) : undefined
        }
      />

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <div className="grid border-t border-line-2 sm:grid-cols-2 [&>*]:min-w-0">
            {s.metrics.map((m, i) => (
              <Reveal
                key={m.label}
                delay={i * 0.08}
                className={`group border-b border-line py-10 sm:py-12 ${i % 2 ? "sm:border-l sm:pl-10" : "sm:pr-10"}`}
              >
                <p
                  className={`display whitespace-nowrap leading-[0.85] transition-colors duration-300 ${i === 0 ? "text-signal" : "group-hover:text-signal"}`}
                  // Long figures (5,090,426) get a smaller size so they always fit their column, on a phone too.
                  style={{ fontSize: `clamp(2.4rem, ${Math.min(11, 60 / m.value.length).toFixed(2)}vw, 8.5rem)` }}
                >
                  {m.value}
                </p>
                <p className="label mt-5 text-mute">{m.label}</p>
              </Reveal>
            ))}
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <dl className="divide-y divide-line border-y border-line">
                {facts
                  .filter((f) => f.value)
                  .map((f) => (
                    <div key={f.label} className="flex items-center justify-between gap-6 py-4">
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
                Figures cover the campaign&apos;s clips on {s.platforms.join(", ")}
                {s.asOf ? `, as of ${s.asOf}. The campaign is still running, so they keep growing.` : "."}
              </p>
            </Reveal>
          </div>

          {s.screenshots && s.screenshots.length > 0 && (
            <div className="mt-16">
              <h2 className="label text-dim">Performance screenshots</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {s.screenshots.map((img) => (
                  <div key={img.src} className="group relative aspect-[9/16] overflow-hidden rounded-xl bg-panel">
                    <Image
                      src={img.src}
                      alt={img.alt}
                      fill
                      sizes="(min-width:1024px) 33vw, 50vw"
                      className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-16 border-t border-line pt-8">
            <ArrowLink href="/case-studies" tone="mute">
              All case studies
            </ArrowLink>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
