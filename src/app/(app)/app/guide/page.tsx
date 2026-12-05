import Link from "next/link";
import { PageTitle } from "@/components/app/Shell";
import { GuideButton } from "@/components/app/WelcomeGuide";
import { GUIDE_SECTIONS, GUIDE_STEPS } from "@/lib/guide";
import { site } from "@/lib/site";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Clipper guide" };

export default function GuidePage() {
  return (
    <>
      <PageTitle
        title="Clipper guide"
        sub="Everything you need to start earning: connecting accounts, joining campaigns, getting clips approved and getting paid."
        action={
          <div className="flex items-center gap-3">
            <span className="text-[0.9375rem] text-mute">Replay the walkthrough</span>
            <GuideButton />
          </div>
        }
      />

      <ol className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {GUIDE_STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded-[22px] border border-line bg-panel p-5">
            <span className="display text-[2.2rem] leading-none text-signal">{i + 1}</span>
            <h2 className="mt-4 text-[1.05rem] font-medium text-bone">{s.title}</h2>
            <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-mute">{s.body}</p>
            <Link href={s.href} className="mt-5 inline-flex h-10 items-center self-start rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40">
              {s.cta}
            </Link>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid grid-cols-1 gap-8 xl:grid-cols-12">
        <nav aria-label="Guide sections" className="xl:col-span-3">
          <ul className="space-y-1 xl:sticky xl:top-[88px]">
            {GUIDE_SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-xl px-3 py-2 text-[0.9375rem] text-mute transition-colors hover:bg-bone/[0.04] hover:text-bone">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-4 xl:col-span-9">
          {GUIDE_SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 rounded-[22px] border border-line bg-panel p-5 sm:p-7">
              <h2 className="display text-[1.5rem] text-bone">{s.title}</h2>
              <ul className="mt-4 space-y-3">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-3 leading-relaxed text-bone/80">
                    <span className="mt-[0.7em] h-1 w-3 shrink-0 bg-signal" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section className="rounded-[22px] border border-line bg-panel-2 p-5 sm:p-7">
            <h2 className="text-[1.1rem] font-medium text-bone">Still stuck?</h2>
            <p className="mt-2 text-mute">Open a ticket in the Discord and the team will help. Include the clip id if it&apos;s about a clip.</p>
            <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-11 items-center rounded-full bg-[#5865f2] px-5 text-[0.9375rem] font-medium text-white">
              Open the Discord
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
