import type { Metadata } from "next";
import { Suspense } from "react";
import { Accordion } from "@/components/ui/Accordion";
import { Container } from "@/components/ui/Section";
import { PlatformIcon, platformNames, type Platform } from "@/components/brand/PlatformIcon";
import { AuthCta, AuthCtaFallback } from "@/components/earn/ViewerChip";
import { getViewer } from "@/lib/server/auth";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Earn: get paid for clipping",
  description: "Post clips on your own Instagram, TikTok and YouTube pages and get paid for the views they get.",
  alternates: { canonical: "/earn" },
};

const PLATFORMS: Platform[] = ["instagram", "tiktok", "shorts"];

const steps = [
  { t: "Sign in with Discord", d: "Your Viralytics account is your Discord account. If you're not in the server yet, join it first." },
  { t: "Connect your pages", d: "Type your handle, put the code we give you in your bio, and we confirm the page is yours. It takes a minute." },
  { t: "Join a campaign and post", d: "Read the brief in your dashboard, make your clips and post them on your connected pages." },
  { t: "Submit the link", d: "Paste each video link. The team reviews it, views are tracked, and approved views are paid at the campaign's rate." },
];

const faq = [
  { q: "Who can join?", a: "Anyone in the Viralytics Discord. Some campaigns ask for connected accounts, a minimum follower count or a certain niche; the brief says so up front." },
  { q: "How is my pay worked out?", a: "Each campaign sets a rate, usually per 1,000 views. Approved views on your clips are multiplied by that rate. Budgets are shared, so when a campaign's budget runs out it stops paying for new views." },
  { q: "Why do I need a code in my bio?", a: "It proves the page is yours, so nobody can submit your videos. Once your account shows as verified you can take the code out of your bio." },
  { q: "My Instagram account can't be found.", a: "Instagram only lets us read Creator and Business accounts. Switching is free: Settings, Account type and tools, Switch to professional account." },
  { q: "When do I get paid?", a: "Payouts are sent by the Viralytics team after a campaign's review window. You can follow every payout in your dashboard." },
];

function Cta({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Suspense fallback={<AuthCtaFallback size={size} />}>
      <AuthCta size={size} />
    </Suspense>
  );
}

/** The Discord invite is only useful before signing in; signed-in clippers are already in the server. */
async function JoinDiscordLink() {
  if (await getViewer()) return null;
  return (
    <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="text-[0.9375rem] text-mute underline-offset-4 transition-colors hover:text-bone hover:underline">
      Not in the Discord yet? Join it first
    </a>
  );
}

/** A worked example of the pay formula, so the one rule that matters is clear before signing up. */
function PayExample() {
  return (
    <figure className="rounded-[26px] bg-panel p-6 ring-1 ring-line sm:p-8">
      <figcaption className="text-[0.9375rem] text-mute">How a payout is worked out, for example</figcaption>
      <dl className="mt-6 space-y-4 text-[1.0625rem]">
        <div className="flex items-baseline justify-between gap-6">
          <dt className="text-mute">Approved views on your clip</dt>
          <dd className="tabular-nums text-bone">48,200</dd>
        </div>
        <div className="flex items-baseline justify-between gap-6">
          <dt className="text-mute">Campaign rate per 1,000 views</dt>
          <dd className="tabular-nums text-bone">$1.50</dd>
        </div>
        <div className="flex items-baseline justify-between gap-6 border-t border-line-2 pt-5">
          <dt className="text-bone">You earn</dt>
          <dd className="display text-[clamp(2.2rem,4vw,3rem)] leading-none tabular-nums text-signal">$72.30</dd>
        </div>
      </dl>
      <p className="mt-6 text-[0.875rem] leading-relaxed text-dim">Every campaign sets its own rate and budget. Only views on approved clips count.</p>
    </figure>
  );
}

export default function EarnPage() {
  return (
    <>
      <section className="pb-20 pt-14 sm:pt-24">
        <Container>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
            <div className="lg:col-span-7">
              <h1 className="display earn-rise text-[clamp(2.7rem,7vw,5.6rem)] text-balance">Clip it. Post it. Get paid for the views.</h1>
              <p className="earn-rise mt-6 max-w-xl text-lg leading-relaxed text-mute [animation-delay:80ms]">
                Join a campaign, post clips on your own pages, and earn for every thousand approved views they get.
              </p>
              <div className="earn-rise mt-9 flex flex-col items-start gap-4 [animation-delay:160ms] sm:flex-row sm:items-center">
                <Cta size="lg" />
                <Suspense fallback={null}>
                  <JoinDiscordLink />
                </Suspense>
              </div>
              <ul className="earn-rise mt-12 flex flex-wrap gap-x-6 gap-y-3 [animation-delay:240ms]" aria-label="Platforms you can post on">
                {PLATFORMS.map((p) => (
                  <li key={p} className="flex items-center gap-2.5 text-[0.9375rem] text-mute">
                    <PlatformIcon name={p} className="h-[18px] w-[18px] text-bone" />
                    {platformNames[p]}
                  </li>
                ))}
              </ul>
            </div>
            <div className="earn-rise [animation-delay:200ms] lg:col-span-5">
              <PayExample />
            </div>
          </div>
        </Container>
      </section>

      <section id="how" className="scroll-mt-24 border-t border-line py-20">
        <Container>
          <h2 className="display text-[clamp(2rem,4.5vw,3.2rem)]">How it works</h2>
          <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {steps.map((s, i) => (
              <li key={s.t} className="border-t border-line-2 pt-5">
                <span className="text-[0.9375rem] tabular-nums text-signal">Step {i + 1}</span>
                <h3 className="mt-3 text-lg font-medium text-bone">{s.t}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-mute">{s.d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section id="questions" className="scroll-mt-24 border-t border-line py-20">
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <h2 className="display text-[clamp(2rem,4.5vw,3.2rem)] lg:col-span-4">Questions</h2>
          <div className="lg:col-span-8">
            <Accordion items={faq} defaultOpen={null} />
          </div>
        </Container>
      </section>

      <section className="border-t border-line py-20">
        <Container className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <h2 className="display max-w-2xl text-[clamp(1.9rem,4vw,3rem)] text-balance">Your first clip can go out today.</h2>
            <p className="mt-4 max-w-lg text-mute">Campaigns, briefs and payouts all live in your dashboard once you sign in.</p>
          </div>
          <Cta size="lg" />
        </Container>
      </section>
    </>
  );
}
