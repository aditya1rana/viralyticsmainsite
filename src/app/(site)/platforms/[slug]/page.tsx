import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { ArrowLink } from "@/components/ui/Open";
import { getPlatform, platforms } from "@/content/platforms";
import { reels as allReels } from "@/content/reels";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";
import { JsonLd, serviceJsonLd } from "@/components/JsonLd";
import { Answers } from "@/components/guides/Answers";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return platforms.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/platforms/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getPlatform(slug);
  if (!p) return {};
  return pageMeta({ ...p.seo, path: `/platforms/${p.slug}` });
}

export default async function PlatformPage({ params }: PageProps<"/platforms/[slug]">) {
  const { slug } = await params;
  const p = getPlatform(slug);
  if (!p) notFound();
  // The platform's own clips first, then the rest of the network's (each keeps its real platform badge).
  const showcase = [
    ...allReels.filter((r) => r.platform === p.reelPlatform),
    ...allReels.filter((r) => r.platform !== p.reelPlatform),
  ].slice(0, 3);
  const idx = platforms.findIndex((x) => x.slug === p.slug);
  const next = platforms[(idx + 1) % platforms.length];

  return (
    <>
      <JsonLd data={serviceJsonLd({ name: `${p.name} clipping`, type: "Video clipping", description: p.body, path: `/platforms/${p.slug}` })} />
      <PageHero
        eyebrow={p.seo.title}
        title={p.headline}
        intro={p.body}
        crumbs={[
          { label: "Platforms", href: "/platforms" },
          { label: p.name, href: `/platforms/${p.slug}` },
        ]}
        actions={
          <Button href={site.bookingUrl} size="lg">
            Plan a {p.name} campaign
          </Button>
        }
        aside={<PortfolioGrid reels={showcase} columns="grid-cols-3" label="icon" sizes="(min-width: 1024px) 170px, 30vw" />}
      />

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <SectionHeading tc="01" eyebrow="How we plan for it" title={`What makes ${p.name} work.`} />
          <div className="mt-14 grid border-t border-line-2 md:grid-cols-3">
            {p.howWePlan.map((a, i) => (
              <Reveal key={a.title} delay={i * 0.06} className={`border-b border-line py-9 md:border-b-0 md:pr-8 ${i ? "md:border-l md:pl-8" : ""}`}>
                <p className="display text-[2.4rem] leading-none text-transparent [-webkit-text-stroke:1.2px_var(--signal)]">0{i + 1}</p>
                <h3 className="wide mt-6 text-xl font-bold">{a.title}</h3>
                <p className="mt-3 text-pretty text-mute">{a.body}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-line py-14">
        <Container>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <ArrowLink href="/platforms" tone="mute">
              All platforms
            </ArrowLink>
            <ArrowLink href={`/platforms/${next.slug}`}>Next: {next.name}</ArrowLink>
          </div>
        </Container>
      </section>

      <Answers tc="02" title={`Clipping on ${p.name}.`} items={p.faq} guides={p.guides} />

      <FinalCTA />
    </>
  );
}
