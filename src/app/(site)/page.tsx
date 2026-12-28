import Link from "next/link";
import { Hero } from "@/components/home/Hero";
import { CutScene } from "@/components/home/CutScene";
import { CampaignSwitcher } from "@/components/home/CampaignSwitcher";
import { Manifesto } from "@/components/home/Manifesto";
import { ProcessTimeline } from "@/components/home/ProcessTimeline";
import {
  AudiencesSection,
  DifferentiatorsSection,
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
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { homeFaq } from "@/content/faq";
import { JsonLd, faqJsonLd } from "@/components/JsonLd";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Clipping agency for brands, podcasters & creators · Viralytics",
  description: site.description,
  path: "/",
  absolute: true,
});

export default function Home() {
  return (
    <>
      <JsonLd data={faqJsonLd(homeFaq)} />
      <Hero />

      <CutScene />

      {/* Our philosophy: lights up word by word as it scrolls past. */}
      <section className="py-20 sm:py-32">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-3">
              <Eyebrow tc="01">Our philosophy</Eyebrow>
            </Reveal>
            <div className="lg:col-span-9">
              <Manifesto
                text="One piece of content shouldn't be limited to one upload or one platform. We give it more places to go, more audiences to meet and more chances to be seen."
                accent={["one", "upload", "platform."]}
              />
              <Reveal delay={0.1} className="mt-8 max-w-2xl sm:mt-10">
                <p className="text-pretty text-lg leading-relaxed text-mute">
                  We turn long videos into short clips, and our clippers post them to audiences of their own.
                </p>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>

      <WorkSection />
      <ServicesOverview />

      {/* Campaign models */}
      <section id="campaigns" className="border-t border-line py-16 sm:py-24 lg:py-32">
        <Container>
          <SectionHeading
            align="split"
            tc="04"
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
                tc="06"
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
      <DifferentiatorsSection />

      {/* FAQ */}
      <section className="border-t border-line py-16 sm:py-24 lg:py-32">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading tc="10" eyebrow="FAQ" title="Straight answers." />
              <Reveal delay={0.1} className="mt-8 text-mute">
                More detail in the{" "}
                <Link href="/guides" className="text-bone underline decoration-signal underline-offset-4">
                  guides
                </Link>
                ,{" "}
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
