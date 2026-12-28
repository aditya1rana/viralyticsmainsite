import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Container, SectionHeading } from "@/components/ui/Section";
import { ProcessTimeline } from "@/components/home/ProcessTimeline";
import { CampaignSwitcher } from "@/components/home/CampaignSwitcher";
import { FinalCTA } from "@/components/home/Sections";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "How a clipping campaign works, step by step",
  description: "The six steps of a clipping campaign: discovery, planning, content creation, distribution, tracking and optimization, and what happens in each.",
  path: "/how-it-works",
});

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="From footage to feeds in six steps."
        accent={["feeds"]}
        intro="Whichever campaign model you choose, every engagement follows the same clear process."
        crumbs={[{ label: "How it works", href: "/how-it-works" }]}
        actions={
          <Button href={site.bookingUrl} size="lg">
            Start with discovery
          </Button>
        }
      />
      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <div className="mx-auto max-w-4xl">
            <ProcessTimeline />
          </div>
        </Container>
      </section>
      <section className="border-t border-line py-14 sm:py-20 lg:py-28">
        <Container>
          <SectionHeading tc="02" eyebrow="Campaign models" title="Step three depends on the model you choose." />
          <div className="mt-14">
            <CampaignSwitcher />
          </div>
        </Container>
      </section>
      <FinalCTA />
    </>
  );
}
