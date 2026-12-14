import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Minus } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { RuleItem } from "@/components/ui/Open";
import { Reveal } from "@/components/ui/Reveal";
import { Accordion } from "@/components/ui/Accordion";
import { Container, SectionHeading } from "@/components/ui/Section";
import { CampaignFinder } from "@/components/campaigns/CampaignFinder";
import { FinalCTA } from "@/components/home/Sections";
import { campaigns } from "@/content/campaigns";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Campaigns",
  description:
    "Reposting campaigns, creative clipping campaigns and end-to-end campaigns. Choose how much creative control you keep and how much we run for you.",
  alternates: { canonical: "/campaigns" },
};

const compare: { label: string; values: (string | boolean)[] }[] = [
  { label: "Who edits the clips", values: ["You, or approved editors", "Clippers, within guidelines", "Viralytics, as scoped"] },
  { label: "Every clip pre-approved by you", values: [true, false, "Optional"] },
  { label: "Many different creative takes", values: [false, true, "As scoped"] },
  { label: "Distribution across the network", values: [true, true, true] },
  { label: "Guidelines written for you", values: ["Optional", "Optional", true] },
  { label: "Performance tracking", values: [true, true, true] },
  { label: "Campaign reporting", values: [true, true, true] },
  { label: "Best when", values: ["Brand consistency is critical", "You want volume and variety", "You want it handled"] },
];

const campaignFaq = [
  {
    q: "Can I combine campaign models?",
    a: "Yes. Some campaigns run approved reposts alongside a creative clipping brief, or start with reposting and expand into creative clipping. We'll recommend a structure once we've seen your content and goals.",
  },
  {
    q: "Why would I choose reposting over creative clipping?",
    a: "Reposting protects your brand identity. Every clip that goes live is an edit you've already approved, so nothing off-message gets pushed across the network on your behalf. Creative clipping trades some of that control for a much wider range of creative angles.",
  },
  {
    q: "How are campaigns priced?",
    a: "Pricing is set per campaign. Some campaigns use CPM-based pricing, where compensation is calculated against verified eligible views. Budgets, CPM rates, minimum view requirements, maximum payouts and eligibility rules all vary by campaign.",
  },
  {
    q: "What do you need from me to get started?",
    a: "Links to your source content or finished clips, your goals, the platforms you care about and any brand guidelines. A strategy call is the quickest way to scope it.",
  },
];

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <Check className="h-4 w-4 text-signal" aria-label="Yes" />;
  if (v === false) return <Minus className="h-4 w-4 text-dim" aria-label="No" />;
  return <span className="text-[0.92rem] text-bone/90">{v}</span>;
}

export default function CampaignsPage() {
  return (
    <>
      <PageHero
        eyebrow="Campaign models"
        tc="CMP"
        title="Three ways to put your content in motion."
        accent={["motion."]}
        intro="Every brand needs a different balance of control, creativity and involvement. Pick the campaign structure that fits — or let us combine them."
        crumbs={[{ label: "Campaigns", href: "/campaigns" }]}
        actions={
          <>
            <Button href={site.bookingUrl} size="lg">
              Book a campaign call
            </Button>
            <Button href="#finder" variant="ghost" size="lg" arrow={false}>
              Find your campaign
            </Button>
          </>
        }
      />

      {/* The three models */}
      <section className="py-20 sm:py-28">
        <Container>
          <div className="grid gap-x-12 gap-y-16 lg:grid-cols-3">
            {campaigns.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.08}>
                <RuleItem href={`/campaigns/${c.slug}`}>
                  <div className="flex items-center justify-between">
                    <span className="display grid h-12 w-12 place-items-center rounded-full bg-signal text-lg text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:rotate-[360deg]">
                      {c.code}
                    </span>
                    <ArrowUpRight className="h-5 w-5 text-dim transition-all duration-300 group-hover:rotate-45 group-hover:text-signal" />
                  </div>
                  <h2 className="display mt-9 text-[clamp(1.7rem,2.6vw,2.3rem)] transition-colors group-hover:text-ember">{c.name}</h2>
                  <p className="wide mt-4 font-semibold text-signal">{c.tagline}</p>
                  <p className="mt-4 text-pretty leading-relaxed text-mute">{c.summary}</p>
                  <p className="label mt-8 text-dim">Ideal for</p>
                  <ul className="mt-3 border-t border-line">
                    {c.idealFor.slice(0, 4).map((x) => (
                      <li key={x} className="border-b border-line py-2.5 text-[0.95rem] text-bone/85">
                        {x}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-7 inline-flex items-center gap-2 font-medium text-bone transition-colors group-hover:text-ember">
                    <span className="link-u">Explore {c.short.toLowerCase()}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </RuleItem>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Brand identity callout */}
      <section className="border-y border-line bg-ink-2 py-20 sm:py-28">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <SectionHeading
                tc="A"
                eyebrow="Why reposting exists"
                title={
                  <>
                    Scale without losing <span className="text-signal">your voice.</span>
                  </>
                }
                intro="Some brands can't have a thousand strangers improvising their message. In a reposting campaign, edits are made by you or approved editors and shown to you first. Only once you approve them do they go to our clippers, who publish them exactly as supplied."
              />
            </div>
            <Reveal delay={0.1} className="lg:col-span-6">
              <ol className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
                {[
                  ["Edit", "Clips are prepared by you or approved editors."],
                  ["Approve", "You review every edit before anything moves."],
                  ["Distribute", "Approved clips go to the clipping network."],
                  ["Publish as-is", "Clippers post them unchanged, per instructions."],
                ].map(([t, d], i) => (
                  <li key={t} className="group relative pt-7">
                    <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line-2" />
                    <span
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-signal transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100"
                    />
                    <span className="display text-2xl text-signal">{String(i + 1).padStart(2, "0")}</span>
                    <p className="wide mt-3 text-xl font-bold">{t}</p>
                    <p className="mt-2 text-mute">{d}</p>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Comparison */}
      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading tc="VS" eyebrow="Compare" title="Side by side." />
          <Reveal delay={0.1} className="-mx-4 mt-12 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <caption className="sr-only">Comparison of Viralytics campaign models</caption>
              <thead>
                <tr className="border-b border-line-2">
                  <th scope="col" className="label w-[28%] py-5 pr-6 font-normal text-dim">
                    Feature
                  </th>
                  {campaigns.map((c) => (
                    <th key={c.slug} scope="col" className="px-6 py-5">
                      <Link href={`/campaigns/${c.slug}`} className="group inline-flex items-center gap-3">
                        <span className="display grid h-7 w-7 place-items-center rounded-full bg-signal text-xs text-ink">{c.code}</span>
                        <span className="wide link-u font-semibold">{c.short}</span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compare.map((row) => (
                  <tr key={row.label} className="border-b border-line transition-colors hover:bg-panel/70">
                    <th scope="row" className="py-4 pr-6 text-[0.95rem] font-normal text-mute">
                      {row.label}
                    </th>
                    {row.values.map((v, i) => (
                      <td key={i} className="px-6 py-4">
                        <Cell v={v} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </Container>
      </section>

      {/* Finder */}
      <section id="finder" className="scroll-mt-24 border-t border-line py-20 sm:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading
                tc="?"
                eyebrow="Not sure?"
                title="Find your campaign in three questions."
                intro="Answer three quick questions and we'll point you to the model that usually fits best."
              />
            </div>
            <Reveal delay={0.1} className="lg:col-span-7">
              <CampaignFinder />
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="border-t border-line py-20 sm:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading tc="FAQ" eyebrow="Campaign questions" title="Before you book." />
            </div>
            <div className="lg:col-span-8">
              <Accordion items={campaignFaq} />
            </div>
          </div>
        </Container>
      </section>

      <FinalCTA />
    </>
  );
}
