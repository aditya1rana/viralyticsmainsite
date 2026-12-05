import type { Metadata } from "next";
import { ArrowUpRight, CalendarClock, Mail } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { DiscordLive } from "@/components/DiscordLive";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact & book a call",
  description: "Book a strategy call with Viralytics or send a business inquiry about clipping and distribution campaigns.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        tc="CTC"
        title="Let's talk about your content."
        accent={["content."]}
        intro="Book a strategy call and we'll look at what you're working with, recommend a campaign model and show you how it could travel. Prefer writing? Send an inquiry below."
        crumbs={[{ label: "Contact", href: "/contact" }]}
      />

      <section className="py-16 sm:py-24">
        <Container>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <Reveal>
                <a
                  href={site.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block overflow-hidden rounded-3xl bg-signal p-8 text-ink sm:p-10"
                >
                  <div aria-hidden className="absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-flare/70 blur-3xl" />
                  <div className="relative flex items-center justify-between">
                    <CalendarClock className="h-7 w-7" />
                    <ArrowUpRight className="h-6 w-6 transition-transform group-hover:rotate-45" />
                  </div>
                  <p className="label relative mt-12 text-ink/70">Recommended</p>
                  <h2 className="display relative mt-3 text-[clamp(2rem,3.4vw,2.8rem)]">Book a strategy call</h2>
                  <p className="relative mt-4 max-w-sm text-ink/75">
                    Pick a time that works for you. Bring links to your content and we&apos;ll come prepared.
                  </p>
                  <p className="mono relative mt-8 break-all text-sm text-ink/80">cal.com/viralytics-oaw1jf</p>
                </a>
              </Reveal>

              <Reveal delay={0.06}>
                <a
                  href={`mailto:${site.email}`}
                  className="group flex items-center justify-between gap-4 rounded-3xl border border-line bg-panel p-6 transition-colors hover:border-line-2"
                >
                  <span className="flex items-center gap-4">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-bone/[0.06] text-bone">
                      <Mail className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block font-medium text-bone">Email</span>
                      <span className="block break-all text-sm text-mute">{site.email}</span>
                    </span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-dim group-hover:text-bone" />
                </a>
              </Reveal>

              <Reveal delay={0.1}>
                <a
                  href={site.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 rounded-3xl border border-line bg-panel p-6 transition-colors hover:border-line-2"
                >
                  <span className="flex items-center gap-4">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#5865F2] text-white">
                      <PlatformIcon name="discord" className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block font-medium text-bone">Clippers: join the Discord</span>
                      <span className="block text-sm text-mute">
                        <DiscordLive variant="inline" />
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-dim group-hover:text-bone" />
                </a>
              </Reveal>

              <Reveal delay={0.14}>
                <div className="rounded-3xl border border-line p-6">
                  <p className="label text-dim">What happens next</p>
                  <ol className="mt-5 space-y-4">
                    {[
                      "We read your message or review your booking.",
                      "We look at the content you've shared.",
                      "You get a recommended campaign structure and next steps.",
                    ].map((s, i) => (
                      <li key={s} className="flex gap-4 text-[0.95rem] text-bone/90">
                        <span className="label mt-0.5 text-signal">0{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="mb-5 flex items-end justify-between">
                <h2 className="display text-3xl">Business inquiry</h2>
                <span className="label text-dim">* required</span>
              </div>
              <InquiryForm />
            </Reveal>
          </div>
        </Container>
      </section>
    </>
  );
}
