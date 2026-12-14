import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Accordion } from "@/components/ui/Accordion";
import { Container, SectionHeading } from "@/components/ui/Section";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { DiscordLive } from "@/components/DiscordLive";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { reels } from "@/content/reels";
import { ArrowUpRight } from "lucide-react";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "For clippers",
  description: "Join the Viralytics clipping community on Discord and take part in short-form clipping and distribution campaigns.",
  alternates: { canonical: "/clippers" },
};

const steps = [
  { t: "Join the Discord", d: "Everything runs through our community server: campaigns, briefs and announcements." },
  { t: "Pick a campaign", d: "Each campaign explains its content, platforms, rules and how payouts work." },
  { t: "Post and submit", d: "Publish on your own pages following the brief, then submit your links for tracking." },
  { t: "Earn on results", d: "Eligible submissions are paid according to that campaign's published terms." },
];

const rules = [
  "Follow each campaign's brief: content, captions, tags and disclosure requirements.",
  "Only post on platforms the campaign allows, inside the campaign window.",
  "No bought views, bots, engagement pods or other artificial activity.",
  "Don't alter approved edits in reposting campaigns.",
  "Respect platform rules and the creators and brands you clip for.",
];

const faq = [
  {
    q: "Do I need a big following to join?",
    a: "Requirements vary by campaign. Some campaigns are open to everyone in the community; others set minimums or platform requirements. Each brief spells it out.",
  },
  {
    q: "How much can I earn?",
    a: "It depends on the campaign. Payout rates, minimum view requirements, maximum payouts and eligibility rules are set per campaign and shared in the brief. We don't publish a universal rate.",
  },
  {
    q: "What's the difference between reposting and creative campaigns?",
    a: "In reposting campaigns you post approved edits exactly as supplied. In creative clipping campaigns you get source footage and make your own edits within the guidelines.",
  },
  {
    q: "Which platforms can I post on?",
    a: "Mainly Instagram Reels, TikTok and YouTube Shorts, plus X on some campaigns. Each campaign lists its eligible platforms.",
  },
];

export default function ClippersPage() {
  return (
    <>
      <PageHero
        eyebrow="For clippers"
        tc="CLP"
        title="Clip for brands. Get paid on results."
        accent={["results."]}
        intro={`Join a community of ${site.clippersLabel} clippers working on short-form campaigns for brands, creators, podcasters and artists.`}
        crumbs={[{ label: "Clippers", href: "/clippers" }]}
        actions={
          <>
            <Button href={site.discordUrl} size="lg">
              Join the Discord
            </Button>
            <Button href="/docs/for-clippers" variant="ghost" size="lg" arrow={false}>
              Read the clipper guide
            </Button>
          </>
        }
        aside={
          <div className="relative">
            <a
              href={site.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-4 border-b border-line-2 pb-5"
            >
              <span className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-[#5865F2] text-white transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-rotate-12 group-hover:scale-110">
                  <PlatformIcon name="discord" className="h-5 w-5" />
                </span>
                <span>
                  <span className="link-u block font-medium text-bone">Viralytics Discord</span>
                  <span className="mt-1 block text-sm text-mute">
                    <DiscordLive variant="inline" />
                  </span>
                </span>
              </span>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-dim transition-all duration-300 group-hover:rotate-45 group-hover:text-signal" />
            </a>
            <PortfolioGrid reels={reels.slice(0, 3)} columns="grid-cols-3" label="icon" sizes="(min-width: 1024px) 160px, 30vw" className="mt-6" />
          </div>
        }
      />

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <SectionHeading tc="01" eyebrow="How it works" title="Four steps from brief to payout." />
          <ol className="mt-16 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Reveal as="li" key={s.t} delay={i * 0.07} className="group relative pt-9">
                <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line-2" />
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-signal transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100"
                />
                <span aria-hidden className="absolute -top-[6px] left-0 h-[13px] w-[13px] rounded-full border-2 border-signal bg-ink transition-colors duration-300 group-hover:bg-signal" />
                <p className="display text-[2.4rem] leading-none text-transparent transition-colors duration-300 [-webkit-text-stroke:1.2px_var(--signal)] group-hover:text-signal">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="wide mt-7 text-xl font-bold">{s.t}</h3>
                <p className="mt-3 text-pretty text-mute">{s.d}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-14 sm:py-20 lg:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading
                tc="02"
                eyebrow="Ground rules"
                title="Real views only."
                intro="Campaigns only work when the reach is real. Submissions are reviewed, and views that can't be verified don't count."
              />
            </div>
            <Reveal delay={0.1} className="lg:col-span-6 lg:col-start-7">
              <ul className="border-t border-line-2">
                {rules.map((r, i) => (
                  <li key={r} className="group flex gap-5 border-b border-line py-5 transition-colors hover:text-bone">
                    <span className="label mt-1 text-signal transition-transform duration-300 group-hover:translate-x-0.5">0{i + 1}</span>
                    <span className="text-bone/90 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1">{r}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-20 lg:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading tc="03" eyebrow="Clipper FAQ" title="Common questions." />
              <Reveal delay={0.1} className="mt-8">
                <Button href={site.discordUrl}>Join the Discord</Button>
              </Reveal>
            </div>
            <div className="lg:col-span-8">
              <Accordion items={faq} />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
