import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, SectionHeading } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { ReelDeck } from "@/components/reels/ReelDeck";
import { getPlatform, platforms } from "@/content/platforms";
import { reels as allReels } from "@/content/reels";
import { site } from "@/lib/site";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return platforms.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/platforms/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getPlatform(slug);
  if (!p) return {};
  return { title: `${p.name} clipping & distribution`, description: `${p.headline} ${p.short}`, alternates: { canonical: `/platforms/${p.slug}` } };
}

export default async function PlatformPage({ params }: PageProps<"/platforms/[slug]">) {
  const { slug } = await params;
  const p = getPlatform(slug);
  if (!p) notFound();
  const reels = allReels.filter((r) => r.platform === p.reelPlatform);
  const idx = platforms.findIndex((x) => x.slug === p.slug);
  const next = platforms[(idx + 1) % platforms.length];

  return (
    <>
      <PageHero
        eyebrow={p.name}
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
      />

      <section className="py-20 sm:py-28">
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

      {reels.length > 0 && (
        <section className="overflow-hidden border-t border-line py-20 sm:py-28">
          <Container>
            <SectionHeading tc="02" eyebrow="From the network" title={`Real posts on ${p.name}.`} />
            <div className="mt-12">
              <ReelDeck reels={reels} />
            </div>
          </Container>
        </section>
      )}

      <section className="border-t border-line py-14">
        <Container>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/platforms" className="inline-flex items-center gap-2 text-mute hover:text-bone">
              <ArrowLeft className="h-4 w-4" /> All platforms
            </Link>
            <Link href={`/platforms/${next.slug}`} className="group inline-flex items-center gap-2 text-bone hover:text-ember">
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
