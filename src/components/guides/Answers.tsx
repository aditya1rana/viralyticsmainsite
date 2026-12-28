import { JsonLd, faqJsonLd } from "@/components/JsonLd";
import { Accordion } from "@/components/ui/Accordion";
import { RowLink } from "@/components/ui/Open";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import type { Faq } from "@/content/faq";
import { getGuide } from "@/content/guides";

/** Guides as rows, for the pages they belong with. */
export function GuideRows({ slugs, className = "" }: { slugs: string[]; className?: string }) {
  return (
    <div className={`border-t border-line ${className}`}>
      {slugs.map((slug) => {
        const g = getGuide(slug);
        return g ? (
          <RowLink key={slug} href={`/guides/${slug}`}>
            <span className="wide block text-lg font-semibold text-bone sm:text-xl">{g.title}</span>
          </RowLink>
        ) : null;
      })}
    </div>
  );
}

/** Straight answers for one kind of client or one platform, with the guides that go further. */
export function Answers({ tc, title, items, guides = [] }: { tc?: string; title: string; items: Faq[]; guides?: string[] }) {
  return (
    <section className="border-t border-line py-14 sm:py-20 lg:py-28">
      <JsonLd data={faqJsonLd(items)} />
      <Container>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading tc={tc} eyebrow="Questions" title={title} />
          </div>
          <div className="lg:col-span-8">
            <Accordion items={items} />
            {guides.length > 0 && (
              <Reveal delay={0.1} className="mt-12">
                <p className="label mb-4 text-dim">Read next</p>
                <GuideRows slugs={guides} />
              </Reveal>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
