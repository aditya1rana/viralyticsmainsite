"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { campaigns, type CampaignModel } from "@/content/campaigns";
import { site } from "@/lib/site";

type Slug = CampaignModel["slug"];
type Option = { label: string; score: Partial<Record<Slug, number>> };

const questions: { q: string; options: Option[] }[] = [
  {
    q: "What are you starting with?",
    options: [
      { label: "Finished short-form clips", score: { reposting: 3 } },
      { label: "Long-form videos or raw footage", score: { "creative-clipping": 2, "end-to-end": 1 } },
      { label: "A mix of both", score: { reposting: 1, "creative-clipping": 1, "end-to-end": 1 } },
    ],
  },
  {
    q: "How strict is your brand identity?",
    options: [
      { label: "Every clip must be exactly on-brand", score: { reposting: 2, "end-to-end": 1 } },
      { label: "Guidelines matter, but creativity is welcome", score: { "creative-clipping": 2 } },
    ],
  },
  {
    q: "How hands-on do you want to be?",
    options: [
      { label: "I want to approve the details", score: { reposting: 1, "creative-clipping": 1 } },
      { label: "Hand it off — run it for me", score: { "end-to-end": 3 } },
    ],
  },
];

export function CampaignFinder() {
  const [answers, setAnswers] = useState<number[]>([]);
  const step = answers.length;
  const done = step === questions.length;

  let result: CampaignModel | undefined;
  if (done) {
    const totals: Record<Slug, number> = { reposting: 0, "creative-clipping": 0, "end-to-end": 0 };
    answers.forEach((a, qi) => {
      const s = questions[qi].options[a].score;
      (Object.keys(s) as Slug[]).forEach((k) => (totals[k] += s[k] ?? 0));
    });
    const best = (Object.keys(totals) as Slug[]).reduce((a, b) => (totals[b] > totals[a] ? b : a));
    result = campaigns.find((c) => c.slug === best);
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <span className="label text-mute">Campaign finder</span>
        <div className="flex items-center gap-1.5" aria-hidden>
          {questions.map((_, i) => (
            <span key={i} className={`h-1.5 w-8 rounded-full transition-colors ${i < step ? "bg-signal" : "bg-bone/10"}`} />
          ))}
        </div>
      </div>
      <div className="relative min-h-[340px] p-6 sm:p-10" aria-live="polite">
        <AnimatePresence mode="wait">
          {!done ? (
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="label text-signal">
                Question {step + 1} of {questions.length}
              </p>
              <h3 className="display mt-4 text-[clamp(1.6rem,3vw,2.4rem)]">{questions[step].q}</h3>
              <div className="mt-8 grid gap-3">
                {questions[step].options.map((o, i) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => setAnswers([...answers, i])}
                    className="group flex items-center justify-between rounded-2xl border border-line-2 bg-ink/60 px-5 py-4 text-left text-bone transition-colors hover:border-signal/60 hover:bg-ink"
                  >
                    {o.label}
                    <ArrowRight className="h-4 w-4 text-dim transition-all group-hover:translate-x-1 group-hover:text-signal" />
                  </button>
                ))}
              </div>
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setAnswers(answers.slice(0, -1))}
                  className="label mt-6 text-dim hover:text-bone"
                >
                  ← Back
                </button>
              )}
            </motion.div>
          ) : (
            result && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="label text-signal">Our suggestion</p>
                <h3 className="display mt-4 text-[clamp(1.8rem,3.4vw,2.8rem)]">{result.name}</h3>
                <p className="mt-4 max-w-xl text-pretty leading-relaxed text-mute">{result.tagline} {result.bestWhen}</p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href={site.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center rounded-full bg-signal px-5 font-medium text-ink hover:bg-ember"
                  >
                    Talk it through on a call
                  </a>
                  <Link
                    href={`/campaigns/${result.slug}`}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-2 px-5 text-bone hover:border-bone/40"
                  >
                    Read about {result.short.toLowerCase()} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAnswers([])}
                    className="label inline-flex items-center gap-2 px-2 text-dim hover:text-bone"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Start over
                  </button>
                </div>
                <p className="mt-8 text-sm text-dim">
                  A starting point, not a verdict — many campaigns combine models. We&apos;ll recommend the right
                  structure once we&apos;ve seen your content.
                </p>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
