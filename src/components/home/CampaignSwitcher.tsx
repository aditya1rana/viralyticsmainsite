"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { campaigns, type CampaignModel } from "@/content/campaigns";
import { ClipTile } from "@/components/visual/ClipTile";

const ease = [0.16, 1, 0.3, 1] as const;

/* ── Model diagrams: each one shows what actually happens to the content ── */

function RepostingDiagram({ reduce }: { reduce: boolean }) {
  return (
    <div className="grid h-full grid-cols-[1fr_auto_1.6fr] items-center gap-4 sm:gap-6">
      <div className="flex flex-col items-center">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="aspect-[9/16] w-full max-w-[120px] text-[15px]"
        >
          <ClipTile seed={2} />
        </motion.div>
        <p className="label mt-3 text-center text-mute">Your edit</p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <motion.span
          initial={reduce ? false : { scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: -8 }}
          transition={{ delay: 0.5, type: "spring", stiffness: 260, damping: 16 }}
          className="display grid h-16 w-16 place-items-center rounded-full border-2 border-signal text-[0.62rem] uppercase tracking-wide text-signal sm:h-20 sm:w-20 sm:text-[0.72rem]"
        >
          Approved
        </motion.span>
        <span className="label text-dim">by you</span>
      </div>
      <div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              initial={reduce ? false : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.9 + i * 0.07, duration: 0.45, ease }}
              className="aspect-[9/16] text-[8px]"
            >
              <ClipTile seed={2} platform={(["instagram", "tiktok", "shorts"] as const)[i % 3]} />
            </motion.div>
          ))}
        </div>
        <p className="label mt-3 text-mute">Identical clips, posted across clipper pages</p>
      </div>
    </div>
  );
}

function CreativeDiagram({ reduce }: { reduce: boolean }) {
  return (
    <div className="grid h-full grid-cols-[1fr_1.6fr] items-center gap-6">
      <div>
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="relative aspect-video overflow-hidden rounded-xl border border-line-2 bg-[linear-gradient(135deg,#1e1e1e,#0c0c0c)]"
        >
          <div className="absolute inset-x-[8%] bottom-[22%] top-[25%] flex items-end gap-[3%]" aria-hidden>
            {Array.from({ length: 18 }).map((_, i) => (
              <span key={i} className="wave-bar flex-1 rounded-full bg-bone/25" style={{ height: `${25 + ((i * 47) % 70)}%`, animationDelay: `${(i % 6) * 0.1}s` }} />
            ))}
          </div>
          <span className="absolute inset-x-[6%] bottom-[10%] h-1 rounded-full bg-bone/10">
            <span className="playhead absolute -top-1 h-3 w-0.5 bg-signal" />
          </span>
        </motion.div>
        <p className="label mt-3 text-mute">Raw footage + your guidelines</p>
      </div>
      <div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              initial={reduce ? false : { opacity: 0, y: 14, rotate: i % 2 ? 4 : -4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 0.4 + i * 0.08, duration: 0.5, ease }}
              className="aspect-[9/16] text-[8px]"
            >
              <ClipTile seed={i} />
            </motion.div>
          ))}
        </div>
        <p className="label mt-3 text-mute">Every clipper cuts their own take</p>
      </div>
    </div>
  );
}

function EndToEndDiagram({ reduce, steps }: { reduce: boolean; steps: string[] }) {
  return (
    <div className="relative mx-auto h-full max-w-md">
      <span aria-hidden className="absolute bottom-3 left-[11px] top-3 w-px bg-line-2" />
      <motion.span
        aria-hidden
        initial={reduce ? false : { scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 2.2, ease: "easeInOut", delay: 0.2 }}
        className="absolute bottom-3 left-[11px] top-3 w-px origin-top bg-signal"
      />
      <ol className="relative space-y-3.5">
        {steps.map((s, i) => (
          <motion.li
            key={s}
            initial={reduce ? false : { opacity: 0.25 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 + i * 0.3, duration: 0.4 }}
            className="flex items-center gap-4"
          >
            <span className="relative z-10 grid h-[23px] w-[23px] shrink-0 place-items-center rounded-full border border-signal bg-ink">
              <span className="h-2 w-2 rounded-full bg-signal" />
            </span>
            <span className="text-[1.02rem] text-bone">{s}</span>
          </motion.li>
        ))}
      </ol>
      <p className="label mt-6 pl-10 text-mute">One team, start to finish</p>
    </div>
  );
}

function Diagram({ model }: { model: CampaignModel }) {
  const reduce = !!useReducedMotion();
  if (model.slug === "reposting") return <RepostingDiagram reduce={reduce} />;
  if (model.slug === "creative-clipping") return <CreativeDiagram reduce={reduce} />;
  return <EndToEndDiagram reduce={reduce} steps={model.weHandle} />;
}

const level = { 1: "Low", 2: "Medium", 3: "High" } as const;

export function CampaignSwitcher() {
  const [active, setActive] = useState(0);
  const c = campaigns[active];

  return (
    <div>
      {/* Selector: three large typographic options on a shared rule */}
      <div role="tablist" aria-label="Campaign models" className="grid border-t border-line-2 sm:grid-cols-3">
        {campaigns.map((m, i) => {
          const on = i === active;
          return (
            <button
              key={m.slug}
              role="tab"
              id={`tab-${m.slug}`}
              aria-selected={on}
              aria-controls={`panel-${m.slug}`}
              onClick={() => setActive(i)}
              className={`group relative border-b border-line py-6 text-left transition-colors sm:border-b-0 sm:py-8 sm:pr-6 ${i ? "sm:border-l sm:pl-6" : ""}`}
            >
              <span aria-hidden className="absolute -top-px left-0 right-0 h-[2px] overflow-hidden">
                {on && <motion.span layoutId="model-rule" className="block h-full bg-signal" transition={{ type: "spring", stiffness: 300, damping: 34 }} />}
              </span>
              <span className={`display block text-[0.95rem] transition-colors ${on ? "text-signal" : "text-dim group-hover:text-mute"}`}>
                Model {m.code}
              </span>
              <span className={`display mt-3 block text-[clamp(1.6rem,2.6vw,2.3rem)] transition-colors ${on ? "text-bone" : "text-bone/35 group-hover:text-bone/70"}`}>
                {m.short}
              </span>
              <span className={`mt-2 block text-pretty text-[0.95rem] transition-colors ${on ? "text-mute" : "text-dim"}`}>{m.tagline}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={c.slug}
          id={`panel-${c.slug}`}
          role="tabpanel"
          aria-labelledby={`tab-${c.slug}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-14"
        >
          {/* Diagram stage */}
          <div className="lg:col-span-7">
            <div className="grid-lines relative flex min-h-[340px] items-center overflow-hidden rounded-3xl border border-line bg-ink-2 p-6 sm:min-h-[380px] sm:p-10">
              <div aria-hidden className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-signal/10 blur-3xl" />
              <div className="relative w-full">
                <Diagram model={c} />
              </div>
            </div>
          </div>

          {/* Explanation */}
          <div className="lg:col-span-5">
            <h3 className="display text-[clamp(1.8rem,3vw,2.6rem)]">{c.name}</h3>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-mute">{c.summary}</p>
            <p className="mt-4 text-pretty leading-relaxed text-mute">{c.whyItWorks}</p>

            <dl className="mt-8 border-t border-line">
              {[
                ["Who edits", c.whoEdits],
                ["Brand control", level[c.brandControl]],
                ["Creative range", level[c.creativeRange]],
                ["Your involvement", level[c.involvement]],
                ["Best when", c.bestWhen],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[140px_1fr] gap-4 border-b border-line py-3">
                  <dt className="text-dim">{k}</dt>
                  <dd className="text-bone">{v}</dd>
                </div>
              ))}
            </dl>

            <Link href={`/campaigns/${c.slug}`} className="group mt-8 inline-flex items-center gap-2 font-medium text-bone hover:text-ember">
              Everything about {c.short.toLowerCase()}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
