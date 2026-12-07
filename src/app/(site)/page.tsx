import Link from "next/link";
import { Hero } from "@/components/home/Hero";
import { Manifesto } from "@/components/home/Manifesto";
import { CampaignSwitcher } from "@/components/home/CampaignSwitcher";
import { ProcessTimeline } from "@/components/home/ProcessTimeline";
import {
  AudiencesSection,
  DifferentiatorsSection,
  FinalCTA,
  NetworkSection,
  PerformanceSection,
  PlatformsBand,
  ServicesOverview,
} from "@/components/home/Sections";
import { Accordion } from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { homeFaq } from "@/content/faq";
import { JsonLd, faqJsonLd } from "@/components/JsonLd";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <>
      <JsonLd data={faqJsonLd(homeFaq)} />
      <Hero />
      <PlatformsBand />

      {/* Intro / philosophy */}
      <section className="py-24 sm:py-36">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-3">
              <Eyebrow tc="00:01">Our philosophy</Eyebrow>
            </Reveal>
            <div className="lg:col-span-9">
              <Manifesto
                text="One piece of content shouldn't be limited to one upload or one platform. We give it more places to go, more audiences to meet and more chances to be seen."
                accent={["one", "upload", "platform."]}
              />
              <Reveal delay={0.1} className="mt-12 grid gap-8 sm:grid-cols-2">
                <p className="text-pretty text-lg leading-relaxed text-mute">
                  Viralytics is a creator-powered clipping and distribution company. We help brands, creators,
                  businesses, artists, podcasters and startups turn long-form video into short-form content that travels.
                </p>
                <p className="text-pretty text-lg leading-relaxed text-mute">
                  Rather than depending entirely on advertising, we put your content in the hands of a distributed
                  network of clippers who publish it to audiences of their own across the platforms where attention lives.
                </p>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>

      <ServicesOverview />

      {/* Campaign models */}
      <section id="campaigns" className="border-t border-line py-24 sm:py-32">
        <Container>
          <SectionHeading
            align="split"
            tc="00:03"
            eyebrow="Campaign models"
            title={
              <>
                Choose how much you <span className="text-signal">control.</span>
              </>
            }
            intro="Keep every edit on-brand with reposting, unlock a thousand creative takes with creative clipping, or hand us the whole thing end-to-end."
          />
          <div className="mt-16">
            <CampaignSwitcher />
          </div>
        </Container>
      </section>

      <NetworkSection />

      {/* Process */}
      <section className="border-t border-line py-24 sm:py-32">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
              <SectionHeading
                tc="00:06"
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
      <section className="border-t border-line py-24 sm:py-32">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading tc="00:11" eyebrow="FAQ" title="Straight answers." />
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
    </>
  );
}
