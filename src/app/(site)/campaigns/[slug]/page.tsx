import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { FanVisual, PipelineVisual, VariantsVisual } from "@/components/visual/ServiceVisuals";
import { campaigns, getCampaign } from "@/content/campaigns";
import { site } from "@/lib/site";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return campaigns.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/campaigns/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCampaign(slug);
  if (!c) return {};
  return {
    title: c.name,
    description: `${c.tagline} ${c.summary}`.slice(0, 300),
    alternates: { canonical: `/campaigns/${c.slug}` },
  };
}

const visuals = {
  reposting: <FanVisual />,
  "creative-clipping": <VariantsVisual />,
  "end-to-end": <PipelineVisual />,
};

export default async function CampaignPage({ params }: PageProps<"/campaigns/[slug]">) {
  const { slug } = await params;
  const c = getCampaign(slug);
  if (!c) notFound();
  const idx = campaigns.findIndex((x) => x.slug === c.slug);
  const next = campaigns[(idx + 1) % campaigns.length];

  return (
    <>
      <PageHero
        eyebrow={`Campaign model ${c.code}`}
        tc={c.code}
        title={c.name}
        intro={c.tagline}
        crumbs={[
          { label: "Campaigns", href: "/campaigns" },
          { label: c.short, href: `/campaigns/${c.slug}` },
        ]}
        actions={
          <>
            <Button href={site.bookingUrl} size="lg">
              Book a strategy call
            </Button>
            <Button href="/campaigns#finder" variant="ghost" size="lg" arrow={false}>
              Not sure? Take the finder
            </Button>
          </>
        }
        aside={visuals[c.slug]}
      />

      <section className="py-20 sm:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <Eyebrow tc="01">Overview</Eyebrow>
              <p className="display text-balance mt-6 text-[clamp(1.6rem,2.8vw,2.4rem)] leading-[1.05]">{c.bestWhen}</p>
            </Reveal>
            <Reveal delay={0.1} className="space-y-6 lg:col-span-6 lg:col-start-7">
              <p className="text-pretty text-lg leading-relaxed text-mute">{c.summary}</p>
              <p className="text-pretty text-lg leading-relaxed text-mute">{c.whyItWorks}</p>
              <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel px-5 py-4">
                <span className="label text-dim">Edited by</span>
                <span className="text-bone">{c.whoEdits}</span>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-20 sm:py-28">
        <Container>
          <SectionHeading tc="02" eyebrow="Workflow" title="How it runs." />
          <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {c.flow.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.07} className="relative rounded-3xl border border-line bg-panel p-7">
                <span className="display text-5xl text-signal/90">0{i + 1}</span>
                <p className="wide mt-8 text-xl font-bold">{s.title}</p>
                <p className="mt-3 text-pretty text-mute">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <div className="grid gap-4 lg:grid-cols-3">
            {[
              { t: "You provide", items: c.youProvide },
              { t: "We handle", items: c.weHandle },
              { t: "Ideal for", items: c.idealFor },
            ].map((col, i) => (
              <Reveal key={col.t} delay={i * 0.07}>
                <div className="h-full rounded-3xl border border-line bg-panel p-7 sm:p-8">
                  <h2 className="label text-signal">{col.t}</h2>
                  <ul className="mt-6 space-y-3.5">
                    {col.items.map((x) => (
                      <li key={x} className="flex items-start gap-3 text-bone/90">
                        <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-signal" />
                        {x}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.1} className="mt-6 rounded-2xl border border-dashed border-line-2 p-6 text-mute">
            Budgets, CPM rates, minimum view requirements, maximum payouts and eligibility rules are set individually
            for each campaign. We don&apos;t promise virality — we structure campaigns around measurable distribution
            and verified eligible views.
          </Reveal>

          <div className="mt-14 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/campaigns" className="inline-flex items-center gap-2 text-mute hover:text-bone">
              <ArrowLeft className="h-4 w-4" /> All campaign models
            </Link>
            <Link href={`/campaigns/${next.slug}`} className="group inline-flex items-center gap-2 text-bone hover:text-ember">
              Next: {next.name}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
