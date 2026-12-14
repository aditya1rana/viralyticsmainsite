import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { HoverClip } from "@/components/reels/HoverClip";
import type { CaseStudy } from "@/content/caseStudies";
import { reels } from "@/content/reels";

/**
 * One case study as an open row: the headline number large, the client and what was done beside it, and the
 * campaign's own clip when there is one. The whole row links to the write-up and fills in on hover.
 */
export function CaseStudyRow({ study }: { study: CaseStudy }) {
  const reel = study.reel ? reels.find((r) => r.id === study.reel) : undefined;
  return (
    <div className="group relative isolate grid gap-8 border-b border-line py-10 sm:py-12 lg:grid-cols-12 lg:items-center lg:gap-10">
      <span
        aria-hidden
        className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 rounded-2xl bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-6 sm:-right-6"
      />
      <div className={reel ? "lg:col-span-5" : "lg:col-span-6"}>
        <p className="label text-mute">{study.headline.label}</p>
        <p className="display mt-3 text-[clamp(4rem,10vw,8rem)] leading-[0.85] text-bone transition-colors duration-300 group-hover:text-signal">
          {study.headline.value}
        </p>
      </div>
      <div className={reel ? "lg:col-span-5" : "lg:col-span-6"}>
        <p className="label flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-signal">{study.category}</span>
          {study.period && <span className="text-dim">{study.period}</span>}
        </p>
        <h3 className="display mt-3 text-[clamp(1.8rem,3vw,2.6rem)]">
          {/* The heading's link covers the whole row, so every part of it opens the study. */}
          <Link href={`/case-studies/${study.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {study.client}
          </Link>
        </h3>
        <p className="mt-4 max-w-xl text-pretty leading-relaxed text-mute">{study.summary}</p>
        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
          {study.metrics.map((m) => (
            <div key={m.label}>
              <dt className="label text-dim">{m.label}</dt>
              <dd className="display mt-1 text-2xl">{m.value}</dd>
            </div>
          ))}
        </dl>
        <span className="mt-7 inline-flex items-center gap-2 font-medium text-bone transition-colors group-hover:text-ember">
          <span className="link-u">Read the case study</span>
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
        </span>
      </div>
      {reel && (
        <div className="relative z-10 w-40 sm:w-48 lg:col-span-2 lg:w-auto">
          <HoverClip reel={reel} label="icon" sizes="200px" />
        </div>
      )}
    </div>
  );
}
