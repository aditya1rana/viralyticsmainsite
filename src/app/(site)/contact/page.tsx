import type { CSSProperties } from "react";
import { ArrowUpRight, CalendarClock, Mail } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { RowLink } from "@/components/ui/Open";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { DiscordLive } from "@/components/DiscordLive";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact us or book a clipping strategy call",
  description: "Tell us about your footage, platforms, goals and budget, or book a strategy call. We'll tell you which clipping campaign fits.",
  path: "/contact",
});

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

      <section className="py-12 sm:py-16 lg:py-24">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-5">
              <Reveal>
                <a
                  href={site.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block overflow-hidden rounded-[28px] bg-signal p-8 text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 active:scale-[0.99] sm:p-10"
                >
                  <div aria-hidden className="glow absolute -bottom-20 -right-16 h-64 w-64" style={{ "--glow": "rgb(255 196 107 / 0.7)", "--soft": "64px" } as CSSProperties} />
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

              <Reveal delay={0.06} className="border-t border-line pt-2">
                <RowLink href={`mailto:${site.email}`}>
                  <span className="flex items-center gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-bone/[0.06] text-bone transition-colors group-hover:bg-signal group-hover:text-ink">
                      <Mail className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium text-bone">Email</span>
                      <span className="block break-all text-sm text-mute">{site.email}</span>
                    </span>
                  </span>
                </RowLink>
                <RowLink href={site.discordUrl}>
                  <span className="flex items-center gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#5865F2] text-white transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-rotate-12">
                      <PlatformIcon name="discord" className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block font-medium text-bone">Clippers: join the Discord</span>
                      <span className="block text-sm text-mute">
                        <DiscordLive variant="inline" />
                      </span>
                    </span>
                  </span>
                </RowLink>
              </Reveal>

              <Reveal delay={0.14} className="pt-6">
                <p className="eyebrow flex items-center gap-3 text-mute">
                  <span aria-hidden className="h-[2px] w-5 bg-signal" />
                  What happens next
                </p>
                <ol className="mt-5 border-t border-line">
                  {[
                    "We read your message or review your booking.",
                    "We look at the content you've shared.",
                    "You get a recommended campaign structure and next steps.",
                  ].map((s, i) => (
                    <li key={s} className="flex gap-4 border-b border-line py-3.5 text-[0.95rem] text-bone/90">
                      <span className="label mt-0.5 text-signal">0{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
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
