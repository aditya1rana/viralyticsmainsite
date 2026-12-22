import Link from "next/link";
import { Bug, Clapperboard, Megaphone, Wallet } from "lucide-react";
import { PageTitle, Panel } from "@/components/app/Shell";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { site } from "@/lib/site";

// Lives inside the signed-in dashboard, which renders per request.
export const instant = false;

export const metadata = { title: "Live support" };

const STEPS = [
  { title: "Join the Discord", body: "The same server the Viralytics bot runs in." },
  { title: "Open a ticket", body: "You get a private channel only you and the mods can see." },
  { title: "A mod helps you there", body: "Explain what's going on. They reply right in your ticket." },
];

const TOPICS = [
  { icon: Megaphone, title: "Campaigns", body: "Joining, rules, account requirements and deadlines." },
  { icon: Clapperboard, title: "Clips and views", body: "Rejected clips, views that look wrong, or a clip that won't submit." },
  { icon: Wallet, title: "Payouts", body: "Earnings, requests and payments that haven't arrived." },
  { icon: Bug, title: "Bugs", body: "Anything broken on the site or in the bot. Screenshots help." },
];

export default function SupportPage() {
  return (
    <>
      <PageTitle
        title="Live support"
        sub="Talk to a real person on the team, in a private Discord ticket."
        action={
          <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#5865f2] px-6 text-[0.9688rem] font-medium text-white transition-colors hover:bg-[#4752c4]">
            <PlatformIcon name="discord" className="h-[18px] w-[18px]" />
            Open a ticket
          </a>
        }
      />

      <ol data-dm className="dm-list grid gap-x-8 gap-y-9 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="drule pt-4" style={{ "--i": i * 2 } as React.CSSProperties}>
            <span className="display text-[3.4rem] leading-none text-signal">{i + 1}</span>
            <h2 className="wide mt-4 text-[1.25rem] font-semibold text-bone">{s.title}</h2>
            <p className="mt-1.5 leading-relaxed text-mute">{s.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-16 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <Panel title="What mods can help with" className="xl:col-span-7">
          <ul data-dm className="dm-list border-b border-line">
            {TOPICS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 border-t border-line py-4 first:border-t-0 first:pt-0">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-signal" strokeWidth={1.8} aria-hidden />
                <div>
                  <h3 className="text-[1.0313rem] font-medium text-bone">{title}</h3>
                  <p className="mt-0.5 text-mute">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Get an answer faster" className="xl:col-span-5">
          <ul className="space-y-3 text-mute">
            {["Say which campaign it's about.", "For a clip, paste its link.", "For a bug, add a screenshot and what you tapped before it happened."].map((t) => (
              <li key={t} className="flex gap-4">
                <span className="mt-[0.7em] h-[2px] w-4 shrink-0 bg-signal" aria-hidden />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-mute">
            Quick question? Try the{" "}
            <Link href="/app/guide" className="hit text-bone underline underline-offset-4">
              clipper guide
            </Link>
            .
          </p>
        </Panel>
      </div>
    </>
  );
}
