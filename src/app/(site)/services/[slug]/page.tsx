import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { ArrowLink } from "@/components/ui/Open";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { CutVisual, FanVisual, PipelineVisual, VariantsVisual } from "@/components/visual/ServiceVisuals";
import { getService, services } from "@/content/services";
import { campaigns } from "@/content/campaigns";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";
import { JsonLd, serviceJsonLd } from "@/components/JsonLd";
import { GuideRows } from "@/components/guides/Answers";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

const own = services.filter((s) => s.href.startsWith("/services/"));
const visuals = { cut: <CutVisual />, fan: <FanVisual />, variants: <VariantsVisual />, pipeline: <PipelineVisual /> };

export async function generateStaticParams() {
  return own.map((s) => ({ slug: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) return {};
  return pageMeta({ title: s.seo?.title ?? s.title, description: s.seo?.description ?? s.lead, path: s.href });
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s || !s.href.startsWith("/services/")) notFound();
  const other = own.find((x) => x.id !== s.id)!;

  return (
    <>
      <JsonLd data={serviceJsonLd({ name: s.title, type: "Video clipping", description: s.body, path: s.href })} />
      <PageHero
        eyebrow={`Service ${s.n}`}
        title={s.title}
        intro={s.lead}
        crumbs={[
          { label: "Services", href: "/services" },
          { label: s.title, href: s.href },
        ]}
        actions={
          <>
            <Button href={site.bookingUrl} size="lg">
              Book a strategy call
            </Button>
            <Button href="/campaigns" variant="ghost" size="lg" arrow={false}>
              Campaign models
            </Button>
          </>
        }
        aside={visuals[s.visual]}
      />

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <Eyebrow tc="01">Overview</Eyebrow>
              <p className="display text-balance mt-6 text-[clamp(1.6rem,2.8vw,2.4rem)] leading-[1.08]">{s.lead}</p>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-6 lg:col-start-7">
              <p className="text-pretty text-lg leading-relaxed text-mute">{s.body}</p>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-14 sm:py-20 lg:py-28">
        <Container>
          <div className="grid gap-14 lg:grid-cols-3">
            {[
              { t: "What you get", items: s.get },
              { t: "Workflow", items: s.workflow, numbered: true },
              { t: "Suitable for", items: s.forWho },
            ].map((col, i) => (
              <Reveal key={col.t} delay={i * 0.06}>
                <h2 className="eyebrow text-signal">{col.t}</h2>
                <ul className="mt-6 border-t border-line">
                  {col.items.map((x, k) => (
                    <li key={x} className="group flex gap-4 border-b border-line py-3.5 text-bone/90 transition-colors hover:text-bone">
                      {col.numbered && <span className="display text-sm text-signal">0{k + 1}</span>}
                      {x}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <SectionHeading tc="02" eyebrow="Run it as a campaign" title="Pick the structure that fits." />
          <div className="mt-12 grid border-t border-line-2 md:grid-cols-3">
            {campaigns.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.05} className={`border-b border-line ${i ? "md:border-l md:pl-8" : ""} md:pr-8`}>
                <Link href={`/campaigns/${c.slug}`} className="group block py-8">
                  <span className="display text-signal">Model {c.code}</span>
                  <h3 className="display mt-4 text-2xl transition-colors group-hover:text-ember">{c.name}</h3>
                  <p className="mt-3 text-pretty text-mute">{c.tagline}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-[0.95rem] font-medium text-bone transition-colors group-hover:text-ember">
                    <span className="link-u">See how it works</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
          <h2 className="label mt-16 text-dim">Read next</h2>
          <GuideRows slugs={["what-is-a-clipping-agency", "clipping-campaign-cost"]} className="mt-4" />
          <div className="mt-10 flex flex-col gap-4 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <ArrowLink href="/services" tone="mute">
              All services
            </ArrowLink>
            <ArrowLink href={other.href}>Next: {other.title}</ArrowLink>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
