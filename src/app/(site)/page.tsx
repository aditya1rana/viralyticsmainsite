import Link from "next/link";
import { Hero } from "@/components/home/Hero";
import { CutScene } from "@/components/home/CutScene";
import { CampaignSwitcher } from "@/components/home/CampaignSwitcher";
import { ProcessTimeline } from "@/components/home/ProcessTimeline";
import {
  AudiencesSection,
  FinalCTA,
  NetworkSection,
  PerformanceSection,
  ServicesOverview,
  WorkSection,
} from "@/components/home/Sections";
import { SideBand } from "@/components/layout/SideBand";
import { Accordion } from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, SectionHeading } from "@/components/ui/Section";
import { homeFaq } from "@/content/faq";
import { JsonLd, faqJsonLd } from "@/components/JsonLd";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <>
      <JsonLd data={faqJsonLd(homeFaq)} />
      <Hero />

      <CutScene />
      <WorkSection />
      <ServicesOverview />

      {/* Campaign models */}
      <section id="campaigns" className="border-t border-line py-16 sm:py-24 lg:py-32">
        <Container>
          <SectionHeading
            align="split"
            tc="03"
            eyebrow="Campaign models"
            title={
              <>
                Choose how much you <span className="text-signal">control.</span>
              </>
            }
            intro="Approve every edit, let clippers get creative, or hand us the whole thing."
          />
          <div className="mt-10 sm:mt-16">
            <CampaignSwitcher />
          </div>
        </Container>
      </section>

      <NetworkSection />

      {/* Process */}
      <section className="border-t border-line py-16 sm:py-24 lg:py-32">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
              <SectionHeading
                tc="05"
                eyebrow="How it works"
                title="From footage to feeds in six steps."
                intro="A clear process, whichever campaign model you choose."
              />
              <Reveal delay={0.1} className="mt-10">
                <Button href={site.bookingUrl}>Start with discovery</Button>
              </Reveal>
            </div>
            <div className="lg:col-span-8">
              <ProcessTimeline />
            </div>
          </div>
        </Container>
      </section>

      <PerformanceSection />
      <AudiencesSection />

      {/* FAQ */}
      <section className="border-t border-line py-16 sm:py-24 lg:py-32">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading tc="08" eyebrow="FAQ" title="Straight answers." />
              <Reveal delay={0.1} className="mt-8 text-mute">
                More detail in the{" "}
                <Link href="/docs" className="text-bone underline decoration-signal underline-offset-4">
                  docs
                </Link>{" "}
                and{" "}
                <Link href="/support" className="text-bone underline decoration-signal underline-offset-4">
                  support center
                </Link>
                .
              </Reveal>
            </div>
            <div className="lg:col-span-8">
              <Accordion items={homeFaq} />
            </div>
          </div>
        </Container>
      </section>

      <FinalCTA />
      <SideBand to="clippers" title="Want to clip instead?" body="Get paid for the views your posts get." />
    </>
  );
}
