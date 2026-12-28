import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { ArrowLink, Note } from "@/components/ui/Open";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { FanVisual, PipelineVisual, VariantsVisual } from "@/components/visual/ServiceVisuals";
import { campaigns, getCampaign } from "@/content/campaigns";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";
import { JsonLd, serviceJsonLd } from "@/components/JsonLd";
import { GuideRows } from "@/components/guides/Answers";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return campaigns.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/campaigns/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCampaign(slug);
  if (!c) return {};
  return pageMeta({ ...c.seo, path: `/campaigns/${c.slug}` });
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
      <JsonLd data={serviceJsonLd({ name: c.name, type: "Clipping campaign", description: `${c.summary} ${c.whyItWorks}`, path: `/campaigns/${c.slug}` })} />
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

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <Reveal>
            <Eyebrow tc="01">Overview</Eyebrow>
            <p className="display text-balance mt-8 max-w-5xl text-[clamp(2.5rem,6.2vw,5.6rem)] leading-[0.95] text-signal">
              {c.statement?.lead ?? c.bestWhen}
            </p>
            {c.statement && (
              <p className="mt-6 max-w-3xl text-pretty text-[clamp(1.2rem,2vw,1.6rem)] leading-[1.45] text-bone/85 sm:mt-8">
                {c.statement.body}
              </p>
            )}
          </Reveal>
          <Reveal delay={0.1} className="mt-12 grid gap-x-12 gap-y-6 border-t border-line pt-8 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3">
            <p className="text-pretty text-lg leading-relaxed text-mute">{c.summary}</p>
            <p className="text-pretty text-lg leading-relaxed text-mute">{c.whyItWorks}</p>
            <dl>
              <dt className="label text-dim">Edited by</dt>
              <dd className="mt-2 text-lg text-bone">{c.whoEdits}</dd>
            </dl>
          </Reveal>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-14 sm:py-20 lg:py-28">
        <Container>
          <SectionHeading tc="02" eyebrow="Workflow" title="How it runs." />
          <ol className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:mt-16 sm:gap-x-10 sm:gap-y-12 lg:grid-cols-4">
            {c.flow.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.08} className="group relative pt-9">
                <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line-2" />
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-signal transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100"
                />
                <span aria-hidden className="absolute -top-[6px] left-0 h-[13px] w-[13px] rounded-full border-2 border-signal bg-ink-2 transition-colors duration-300 group-hover:bg-signal" />
                <span className="display text-[2.4rem] leading-none text-signal/90 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-1 sm:text-[3.2rem]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="wide mt-4 text-lg font-bold sm:mt-6 sm:text-xl">{s.title}</p>
                <p className="mt-3 text-pretty leading-relaxed text-mute">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <div className="grid gap-x-12 gap-y-14 lg:grid-cols-3">
            {[
              { t: "You provide", items: c.youProvide },
              { t: "We handle", items: c.weHandle },
              { t: "Ideal for", items: c.idealFor },
            ].map((col, i) => (
              <Reveal key={col.t} delay={i * 0.07}>
                <h2 className="eyebrow flex items-center gap-3 text-signal">
                  <span aria-hidden className="h-[2px] w-5 bg-signal" />
                  {col.t}
                </h2>
                <ul className="mt-6 border-t border-line">
                  {col.items.map((x) => (
                    <li
                      key={x}
                      className="group flex items-start gap-3 border-b border-line py-3.5 text-bone/90 transition-colors hover:text-bone"
                    >
                      <span
                        aria-hidden
                        className="mt-[0.7em] h-px w-3 shrink-0 bg-signal transition-[width] duration-300 group-hover:w-5"
                      />
                      {x}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.1} className="mt-14 max-w-3xl">
            <Note>
              Budgets, CPM rates, minimum view requirements, maximum payouts and eligibility rules are set individually
              for each campaign. We don&apos;t promise virality — we structure campaigns around measurable distribution
              and verified eligible views.
            </Note>
          </Reveal>

          <h2 className="label mt-16 text-dim">Read next</h2>
          <GuideRows slugs={["clipping-campaign-cost", "how-to-choose-a-clipping-agency"]} className="mt-4" />
          <div className="mt-10 flex flex-col gap-4 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <ArrowLink href="/campaigns" tone="mute">
              All campaign models
            </ArrowLink>
            <ArrowLink href={`/campaigns/${next.slug}`}>Next: {next.name}</ArrowLink>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
