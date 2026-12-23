import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageTitle } from "@/components/app/Shell";
import { ReplayGuide } from "@/components/app/WelcomeGuide";
import { GUIDE_SECTIONS, GUIDE_STEPS } from "@/lib/guide";
import { site } from "@/lib/site";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Clipper guide" };

export default function GuidePage() {
  return (
    <>
      <PageTitle title="Clipper guide" sub="Everything you need to start earning: connecting accounts, joining campaigns, getting clips approved and getting paid." action={<ReplayGuide />} />

      <ol data-dm className="dm-list grid gap-x-8 gap-y-10 sm:grid-cols-2 2xl:grid-cols-4">
        {GUIDE_STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col">
            <Link href={s.href} className="drule group flex flex-1 flex-col pt-4">
              <span className="display text-[3.4rem] leading-none text-signal">{i + 1}</span>
              <h2 className="wide mt-4 text-[1.25rem] font-semibold leading-snug text-bone">{s.title}</h2>
              <p className="mt-2 flex-1 leading-relaxed text-mute">{s.body}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-bone transition-colors group-hover:text-signal">
                {s.cta} <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="mt-16 grid grid-cols-1 gap-x-14 gap-y-8 xl:grid-cols-12">
        <nav aria-label="Guide sections" className="xl:col-span-3">
          <ul className="flex flex-wrap gap-x-6 xl:sticky xl:top-[92px] xl:flex-col">
            {GUIDE_SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex h-11 items-center text-[0.9688rem] text-mute transition-[color,translate] duration-300 ease-[var(--ease-out-expo)] hover:text-bone xl:hover:translate-x-1">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-14 xl:col-span-9">
          {GUIDE_SECTIONS.map((s) => (
            <section key={s.id} id={s.id} data-dm className="drule scroll-mt-20 pt-5">
              <h2 className="display text-[clamp(1.7rem,3vw,2.2rem)] text-bone">{s.title}</h2>
              <ul className="dm-rise mt-5 max-w-[68ch] space-y-3.5 text-[1.0313rem]">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-4 leading-relaxed text-bone/80">
                    <span className="mt-[0.75em] h-[2px] w-4 shrink-0 bg-signal" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section data-dm className="drule pt-5">
            <h2 className="display text-[clamp(1.7rem,3vw,2.2rem)] text-bone">Still stuck?</h2>
            <p className="mt-3 max-w-[60ch] text-mute">Open a ticket in the Discord and the team will help. Include the clip id if it&apos;s about a clip.</p>
            <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-12 items-center rounded-full bg-[#5865f2] px-6 text-[0.9688rem] font-medium text-white transition-colors hover:bg-[#4752c4]">
              Open the Discord
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
