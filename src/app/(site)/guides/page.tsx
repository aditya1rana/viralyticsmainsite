import { PageHero } from "@/components/ui/PageHero";
import { RowLink } from "@/components/ui/Open";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { FinalCTA } from "@/components/home/Sections";
import { guides, type Guide } from "@/content/guides";
import { reels } from "@/content/reels";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Clipping guides for brands and clippers",
  description: "Plain answers about clipping: what an agency does, what a campaign costs, how to choose one, how to clip a podcast and how to get paid for clips.",
  path: "/guides",
});

const GROUPS: { side: Guide["side"]; label: string }[] = [
  { side: "brands", label: "For brands and creators" },
  { side: "clippers", label: "For clippers" },
];

export default function GuidesIndex() {
  return (
    <>
      <PageHero
        eyebrow="Guides"
        tc="GDE"
        title="Clipping, explained plainly."
        accent={["plainly."]}
        intro="The questions people ask us before a first campaign, with real numbers where we have them."
        crumbs={[{ label: "Guides", href: "/guides" }]}
        aside={<PortfolioGrid reels={reels.slice(3, 6)} columns="grid-cols-3" label="icon" sizes="(min-width: 1024px) 170px, 30vw" />}
      />
      <section className="py-14 sm:py-20 lg:py-28">
        <Container className="space-y-16 sm:space-y-24">
          {GROUPS.map(({ side, label }) => (
            <Reveal key={side} className="grid gap-6 lg:grid-cols-12">
              <h2 className="eyebrow flex h-fit items-center gap-3 text-signal lg:col-span-4 lg:pt-8">
                <span aria-hidden className="h-[2px] w-5 bg-signal" />
                {label}
              </h2>
              <div className="border-t border-line lg:col-span-8">
                {guides
                  .filter((g) => g.side === side)
                  .map((g) => (
                    <RowLink key={g.slug} href={`/guides/${g.slug}`}>
                      <h3 className="wide text-xl font-bold tracking-[-0.02em] text-bone sm:text-2xl">{g.title}</h3>
                      <span className="mt-2 block text-pretty text-mute">{g.description}</span>
                    </RowLink>
                  ))}
              </div>
            </Reveal>
          ))}
        </Container>
      </section>
      <FinalCTA />
    </>
  );
}
