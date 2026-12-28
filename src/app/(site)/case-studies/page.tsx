import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { CaseStudyRow } from "@/components/reels/CaseStudyRow";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { reels } from "@/content/reels";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { publishedCaseStudies } from "@/content/caseStudies";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Clipping case studies with real numbers",
  description: "What our clipping campaigns did, with the clips, clippers and views for each: 15M+ views for Zarna Garg, 1.5M for a health app, and Duel, live now.",
  path: "/case-studies",
});

export default function CaseStudiesPage() {
  return (
    <>
      <PageHero
        eyebrow="Case studies"
        tc="CS"
        title="Results, tracked video by video."
        accent={["tracked"]}
        intro="Real campaigns, real numbers. We only publish results that have been tracked and verified."
        crumbs={[{ label: "Case studies", href: "/case-studies" }]}
      />

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          {publishedCaseStudies.length > 0 && (
            <div className="border-t border-line-2">
              {publishedCaseStudies.map((s, i) => (
                <Reveal key={s.slug} delay={i * 0.06}>
                  <CaseStudyRow study={s} />
                </Reveal>
              ))}
            </div>
          )}

          <Reveal delay={0.1} className={publishedCaseStudies.length > 0 ? "mt-16" : ""}>
            <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="eyebrow flex items-center gap-3 text-mute">
                  <span aria-hidden className="h-[2px] w-5 bg-signal" />
                  {publishedCaseStudies.length > 0 ? "More write-ups in progress" : "Write-ups in progress"}
                </p>
                <p className="display text-balance mt-6 text-[clamp(2rem,4vw,3.4rem)]">Your campaign could be the next one here.</p>
                <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-mute">
                  Every result we publish is tracked video by video. Until the next write-up lands, the clips themselves are
                  the proof: play any of them below.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
                <Button href={site.bookingUrl}>Book a strategy call</Button>
                <Button href="/work" variant="ghost" arrow={false}>
                  See the portfolio
                </Button>
              </div>
            </div>
            <PortfolioGrid reels={reels} className="mt-14" />
          </Reveal>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
