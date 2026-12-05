import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowUpRight, BookOpenText, CalendarClock, Mail } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Accordion } from "@/components/ui/Accordion";
import { Container, SectionHeading } from "@/components/ui/Section";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with a Viralytics campaign, a clipper question, or a data request.",
  alternates: { canonical: "/support" },
};

const faq = [
  { q: "How do I start a new campaign?", a: "Book a strategy call or send an inquiry from the contact page. We'll scope the campaign with you." },
  { q: "I'm a clipper with a payout question.", a: "Check the campaign's brief in the Discord first — payout terms are set per campaign. If you still need help, contact us with the campaign name and your Discord username." },
  { q: "Why didn't my views count?", a: "Only eligible, verifiable views count. Common reasons are breaking the brief, posting outside the campaign window or on an ineligible platform, or views that can't be confirmed at the source." },
  { q: "How do I ask you to delete my data?", a: "Follow the steps on our data deletion page or email us with the subject 'Data deletion request'." },
  { q: "Is something down?", a: "Our status page runs live checks of the website, booking, Discord and forms." },
];

export default function SupportPage() {
  const channels = [
    { href: site.bookingUrl, icon: CalendarClock, t: "Book a call", d: "New campaigns and strategy", ext: true },
    { href: `mailto:${site.email}`, icon: Mail, t: "Email us", d: site.email, ext: true },
    { href: site.discordUrl, icon: null, t: "Discord", d: "Clipper questions and briefs", ext: true },
    { href: "/docs", icon: BookOpenText, t: "Docs", d: "Guides and definitions", ext: false },
    { href: "/status", icon: Activity, t: "System status", d: "Live service checks", ext: false },
  ];
  return (
    <>
      <PageHero
        eyebrow="Support center"
        tc="SUP"
        title="How can we help?"
        intro="Brands, clippers and anyone with a question — pick a channel or send us a request."
        crumbs={[{ label: "Support", href: "/support" }]}
      />
      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {channels.map((c, i) => {
              const inner = (
                <>
                  <span className="flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-bone/[0.06] text-signal">
                      {c.icon ? <c.icon className="h-5 w-5" /> : <PlatformIcon name="discord" className="h-5 w-5 text-bone" />}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-dim transition-all group-hover:rotate-45 group-hover:text-bone" />
                  </span>
                  <span className="mt-6 block font-medium text-bone">{c.t}</span>
                  <span className="mt-1 block break-all text-sm text-mute">{c.d}</span>
                </>
              );
              const cls = "group block h-full rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-line-2";
              return (
                <Reveal key={c.t} delay={i * 0.04}>
                  {c.ext ? (
                    <a href={c.href} target={c.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" className={cls}>
                      {inner}
                    </a>
                  ) : (
                    <Link href={c.href} className={cls}>
                      {inner}
                    </Link>
                  )}
                </Reveal>
              );
            })}
          </div>

          <div className="mt-20 grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading tc="01" eyebrow="Contact support" title="Send a request." intro="Tell us what's going on and we'll reply by email." />
            </div>
            <Reveal delay={0.08} className="lg:col-span-7">
              <InquiryForm variant="support" />
            </Reveal>
          </div>

          <div className="mt-24 grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading tc="02" eyebrow="Quick answers" title="Common questions." />
            </div>
            <div className="lg:col-span-8">
              <Accordion items={faq} defaultOpen={null} />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
