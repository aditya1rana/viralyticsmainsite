import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Accordion } from "@/components/ui/Accordion";
import { Container, SectionHeading } from "@/components/ui/Section";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { DiscordLive } from "@/components/DiscordLive";
import { ClipTile } from "@/components/visual/ClipTile";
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
          <div className="relative rounded-3xl border border-line bg-panel p-6">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#5865F2] text-white">
                  <PlatformIcon name="discord" className="h-5 w-5" />
                </span>
                <span className="font-medium">Viralytics Discord</span>
              </span>
              <span className="label text-dim">Live</span>
            </div>
            <p className="mt-5 text-mute">
              <DiscordLive variant="inline" />
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[1, 4, 0].map((s) => (
                <div key={s} className="aspect-[9/16] text-[13px]">
                  <ClipTile seed={s} />
                </div>
              ))}
            </div>
          </div>
        }
      />

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading tc="01" eyebrow="How it works" title="Four steps from brief to payout." />
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.07}>
                <div className="h-full rounded-3xl border border-line bg-panel p-7">
                  <div className="flex items-center justify-between">
                    <p className="display text-[2.4rem] leading-none text-transparent [-webkit-text-stroke:1.2px_var(--signal)]">{String(i + 1).padStart(2, "0")}</p>
                                      </div>
                  <h3 className="wide mt-10 text-xl font-bold">{s.t}</h3>
                  <p className="mt-3 text-pretty text-mute">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-20 sm:py-28">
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
              <ul className="divide-y divide-line rounded-3xl border border-line bg-panel">
                {rules.map((r, i) => (
                  <li key={r} className="flex gap-5 px-6 py-5">
                    <span className="label mt-1 text-signal">0{i + 1}</span>
                    <span className="text-bone/90">{r}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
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
