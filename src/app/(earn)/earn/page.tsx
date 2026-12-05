import type { Metadata } from "next";
import { Suspense } from "react";
import { Accordion } from "@/components/ui/Accordion";
import { Container } from "@/components/ui/Section";
import { Board } from "@/components/earn/Board";
import { CampaignCard } from "@/components/earn/CampaignCard";
import { ApprovedFeed, Leaderboard } from "@/components/earn/Feeds";
import { SignInButton } from "@/components/earn/ViewerChip";
import { getBoard, getLeaderboard, getNetworkTotals, getRecentApproved } from "@/lib/server/campaigns";
import { compact, money } from "@/lib/format";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Earn: get paid for clipping",
  description: "Join live clipping campaigns, post clips on your own pages and get paid for the views they get. Instagram, TikTok and YouTube Shorts.",
  alternates: { canonical: "/earn" },
};

const steps = [
  { t: "Sign in with Discord", d: "Your Viralytics account is your Discord account. If you're not in the server yet, join it first." },
  { t: "Connect your pages", d: "Type your handle, put the code we give you in your bio, and we confirm the account is yours. Takes a minute." },
  { t: "Join a campaign and post", d: "Read the brief, make your clips and post them on your connected pages." },
  { t: "Submit the link", d: "Paste each video link. Staff review it, views are tracked, and approved views are paid at the campaign's rate." },
];

const faq = [
  { q: "Who can join?", a: "Anyone in the Viralytics Discord. Some campaigns ask for connected accounts, a minimum follower count or a certain niche; the brief says so up front." },
  { q: "How is my pay worked out?", a: "Each campaign sets a rate, usually per 1,000 views. Approved views on your clips are multiplied by that rate. Budgets are shared, so when a campaign's budget runs out it stops paying for new views." },
  { q: "Why do I need a code in my bio?", a: "It proves the page is yours, so nobody can submit your videos. Once your account shows as verified you can take the code out of your bio." },
  { q: "My Instagram account can't be found.", a: "Instagram only lets us read Creator and Business accounts. Switching is free: Settings, Account type and tools, Switch to professional account." },
  { q: "When do I get paid?", a: "Payouts are sent by the Viralytics team after a campaign's review window. You can follow every payout in your dashboard." },
];

async function Totals() {
  const t = await getNetworkTotals().catch(() => null);
  if (!t) return null;
  const items = [
    { v: money(t.openBudget), l: "open budget right now" },
    { v: String(t.liveCampaigns), l: t.liveCampaigns === 1 ? "live campaign" : "live campaigns" },
    { v: compact(t.approvedViews), l: "approved views" },
  ];
  return (
    <dl className="grid grid-cols-3 divide-x divide-line border-y border-line">
      {items.map((i) => (
        <div key={i.l} className="px-3 py-4 first:pl-0 sm:px-6">
          <dt className="sr-only">{i.l}</dt>
          <dd>
            <span className="display block text-[clamp(1.4rem,3.4vw,2.4rem)] leading-none text-bone">{i.v}</span>
            <span className="label mt-2 block text-mute">{i.l}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

async function Campaigns() {
  const board = await getBoard().catch(() => null);
  if (!board) {
    return (
      <div className="rounded-[20px] border border-dashed border-line-2 px-6 py-14 text-center">
        <p className="text-lg text-bone">Campaigns couldn&apos;t load right now.</p>
        <p className="mt-2 text-mute">Refresh in a minute, or find them in the Discord.</p>
      </div>
    );
  }
  return (
    <>
      <Board campaigns={board.live} />
      {board.ended.length > 0 && (
        <div className="mt-16">
          <h3 className="wide text-xl font-semibold text-bone">Recently ended</h3>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {board.ended.map((c) => (
              <li key={c.id}>
                <CampaignCard c={c} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

async function Activity() {
  const [leaders, recent] = await Promise.all([getLeaderboard({ days: 30, take: 10 }).catch(() => []), getRecentApproved(10).catch(() => [])]);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="lb" className="rounded-[20px] border border-line bg-panel p-5 sm:p-7">
        <h2 id="lb" className="wide text-xl font-semibold text-bone">
          Top clippers, last 30 days
        </h2>
        <p className="mt-1 text-[0.9375rem] text-mute">Ranked by approved views.</p>
        <div className="mt-4">
          <Leaderboard rows={leaders} />
        </div>
      </section>
      <section aria-labelledby="feed" className="rounded-[20px] border border-line bg-panel p-5 sm:p-7">
        <h2 id="feed" className="wide flex items-center gap-2.5 text-xl font-semibold text-bone">
          <span className="rec-dot green" aria-hidden /> Just approved
        </h2>
        <p className="mt-1 text-[0.9375rem] text-mute">The latest clips staff signed off on.</p>
        <div className="mt-4">
          <ApprovedFeed clips={recent} />
        </div>
      </section>
    </div>
  );
}

export default function EarnPage() {
  return (
    <>
      <section className="relative overflow-hidden pb-12 pt-14 sm:pt-20">
        <div aria-hidden className="grid-lines absolute inset-0 -z-10 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="display earn-rise text-[clamp(2.7rem,7vw,5.6rem)] text-balance">Clip it. Post it. Get paid for the views.</h1>
              <p className="earn-rise mt-6 max-w-xl text-lg text-mute [animation-delay:80ms]">
                Pick a live campaign, post clips on your own Instagram, TikTok or YouTube, and earn for every thousand views they get.
              </p>
              <div className="earn-rise mt-8 flex flex-col gap-3 [animation-delay:160ms] sm:flex-row">
                <SignInButton size="lg" label="Start with Discord" />
                <a href="#campaigns" className="inline-flex h-13 items-center justify-center rounded-full border border-line-2 px-6 text-base text-bone transition-colors hover:border-bone/40">
                  See live campaigns
                </a>
              </div>
            </div>
            <div className="earn-rise [animation-delay:240ms] lg:col-span-5">
              <Suspense fallback={<div className="h-[98px] border-y border-line" />}>
                <Totals />
              </Suspense>
            </div>
          </div>
        </Container>
      </section>

      <section id="campaigns" className="scroll-mt-24 py-10">
        <Container>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h2 className="display text-[clamp(2rem,4.5vw,3.4rem)]">Live campaigns</h2>
            <p className="max-w-md text-mute">Budget left updates as clips are approved. When the meter runs out, the campaign stops paying for new views.</p>
          </div>
          <Suspense fallback={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-[300px] animate-pulse rounded-[20px] border border-line bg-panel" />)}</div>}>
            <Campaigns />
          </Suspense>
        </Container>
      </section>

      <section id="leaderboard" className="scroll-mt-24 py-16">
        <Container>
          <Suspense fallback={<div className="h-[520px] rounded-[20px] border border-line bg-panel" />}>
            <Activity />
          </Suspense>
        </Container>
      </section>

      <section id="how" className="scroll-mt-24 py-16">
        <Container>
          <h2 className="display text-[clamp(2rem,4.5vw,3.4rem)]">How it works</h2>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-[20px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.t} className="bg-ink p-6 sm:p-7">
                <span className="display text-[2.4rem] leading-none text-signal">{i + 1}</span>
                <h3 className="mt-6 text-lg font-medium text-bone">{s.t}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-mute">{s.d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <SignInButton label="Sign in with Discord" />
            <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="text-[0.9375rem] text-mute underline-offset-4 hover:text-bone hover:underline">
              Not in the Discord yet? Join it here
            </a>
          </div>
        </Container>
      </section>

      <section className="py-16">
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <h2 className="display text-[clamp(2rem,4.5vw,3.4rem)] lg:col-span-4">Questions</h2>
          <div className="lg:col-span-8">
            <Accordion items={faq} defaultOpen={null} />
          </div>
        </Container>
      </section>
    </>
  );
}
