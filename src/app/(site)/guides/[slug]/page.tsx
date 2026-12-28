import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd, articleJsonLd, faqJsonLd } from "@/components/JsonLd";
import { SideBand } from "@/components/layout/SideBand";
import { FinalCTA } from "@/components/home/Sections";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { Accordion } from "@/components/ui/Accordion";
import { DocPage } from "@/components/ui/DocPage";
import { getGuide, guides } from "@/content/guides";
import { reels } from "@/content/reels";
import { pageMeta } from "@/lib/seo";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return pageMeta({ title: g.seoTitle, description: g.description, path: `/guides/${g.slug}`, article: { published: g.published, updated: g.updated } });
}

const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  const path = `/guides/${g.slug}`;
  const at = guides.findIndex((x) => x.slug === g.slug);
  const clips = [0, 1, 2].map((k) => reels[(at + k) % reels.length]);

  return (
    <>
      <JsonLd data={articleJsonLd({ headline: g.title, description: g.description, path, published: g.published, updated: g.updated })} />
      <JsonLd data={faqJsonLd(g.faq)} />
      <DocPage
        eyebrow={g.side === "clippers" ? "Guide for clippers" : "Guide"}
        title={g.title}
        intro={g.answer}
        updated={longDate(g.updated)}
        crumbs={[
          { label: "Guides", href: "/guides" },
          { label: g.title, href: path },
        ]}
        aside={<PortfolioGrid reels={clips} columns="grid-cols-3" label="icon" sizes="(min-width: 1024px) 170px, 30vw" />}
        toc={[...g.sections.map((s) => ({ id: s.id, label: s.title })), { id: "questions", label: "Questions" }]}
        related={g.related}
      >
        {g.sections.map((s, k) => (
          <section key={s.id} className="!mt-0">
            <h2 id={s.id} className={k === 0 ? "!mt-0" : undefined}>
              {s.title}
            </h2>
            <div className="prose-vx mt-4">{s.body}</div>
          </section>
        ))}
        <section className="!mt-0">
          <h2 id="questions">Questions</h2>
          <div className="mt-6 [&_h3]:!m-0">
            <Accordion items={g.faq} />
          </div>
        </section>
        {g.sources && (
          <section className="!mt-0">
            <h2 id="sources">Sources</h2>
            <ul className="mt-4">
              {g.sources.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </DocPage>
      {g.side === "clippers" ? <SideBand to="clippers" title="Ready to clip?" body="See the campaigns and what they pay." /> : <FinalCTA />}
    </>
  );
}
