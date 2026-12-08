import Link from "next/link";
import { Bug, Clapperboard, Megaphone, Wallet } from "lucide-react";
import { PageTitle } from "@/components/app/Shell";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { site } from "@/lib/site";

// Lives inside the signed-in dashboard, which renders per request.
export const instant = false;

export const metadata = { title: "Live support" };

const STEPS = [
  { title: "Join the Discord", body: "Use the button above. It's the same server the Viralytics bot runs in." },
  { title: "Open a ticket", body: "Go to the support channel and open a ticket. You get a private channel that only you and the mods can see." },
  { title: "A mod helps you there", body: "Explain what's going on. A mod replies right there in your ticket." },
];

const TOPICS = [
  { icon: Megaphone, title: "Campaigns", body: "Joining, campaign rules, account requirements and deadlines." },
  { icon: Clapperboard, title: "Clips and views", body: "Rejected clips, views that look wrong, or a clip that won't submit." },
  { icon: Wallet, title: "Payouts", body: "Earnings, payout requests and payments that haven't arrived." },
  { icon: Bug, title: "Bugs", body: "Anything broken on the website or in the bot. Screenshots help a lot." },
];

export default function SupportPage() {
  return (
    <>
      <PageTitle title="Live support" sub="Talk to a real person on the Viralytics team. Support runs through tickets in our Discord." />

      <section className="rounded-[22px] border border-[#5865f2]/35 bg-[#5865f2]/[0.08] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#5865f2] text-white">
              <PlatformIcon name="discord" className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-[1.1rem] font-medium text-bone">Open a ticket in our Discord</h2>
              <p className="mt-0.5 text-[0.9375rem] text-mute">Mods answer questions about campaigns, clips, payouts and any bugs you find.</p>
            </div>
          </div>
          <a
            href={site.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#5865f2] px-5 text-[0.9375rem] font-medium text-white transition-colors hover:bg-[#4752c4]"
          >
            <PlatformIcon name="discord" className="h-4 w-4" />
            Join the Discord
          </a>
        </div>
        <p className="mt-4 text-[0.85rem] text-dim">
          Invite link: <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="text-mute underline underline-offset-2 hover:text-bone">{site.discordUrl.replace(/^https:\/\//, "")}</a>
        </p>
      </section>

      <h2 className="mt-10 font-medium text-bone">How it works</h2>
      <ol className="mt-3 grid gap-3 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-[20px] border border-line bg-panel p-5">
            <span className="display text-[1.8rem] leading-none text-signal">{i + 1}</span>
            <h3 className="mt-3 font-medium text-bone">{s.title}</h3>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-mute">{s.body}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 font-medium text-bone">What mods can help with</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {TOPICS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-3.5 rounded-[20px] border border-line bg-panel p-5">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-signal" strokeWidth={1.8} aria-hidden />
            <div>
              <h3 className="font-medium text-bone">{title}</h3>
              <p className="mt-1 text-[0.9375rem] text-mute">{body}</p>
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-10 rounded-[22px] border border-line bg-panel-2 p-5 sm:p-7">
        <h2 className="font-medium text-bone">Get an answer faster</h2>
        <ul className="mt-3 space-y-2 text-[0.9375rem] text-mute">
          <li>Say which campaign it&apos;s about.</li>
          <li>For a clip, paste the clip link or its id from My clips.</li>
          <li>For a bug, add a screenshot and what you clicked before it happened.</li>
        </ul>
        <p className="mt-4 text-[0.9375rem] text-mute">
          Quick question? The{" "}
          <Link href="/app/guide" className="text-bone underline underline-offset-2">
            Clipper guide
          </Link>{" "}
          may already answer it.
        </p>
      </section>
    </>
  );
}
