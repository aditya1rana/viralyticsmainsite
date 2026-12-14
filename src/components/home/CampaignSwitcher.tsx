"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { campaigns, type CampaignModel } from "@/content/campaigns";
import { ClipPoster } from "@/components/reels/ClipPoster";
import { reels } from "@/content/reels";
import { useLite } from "@/lib/lite";


/* ── Model diagrams: each one shows what actually happens to the content ── */

const CYCLE = 4.8;
/**
 * With motion off (phones, slow devices, reduced motion) every piece is set to its resting, visible state.
 * Leaving `animate` empty there would strand pieces in the first frame the server drew, which is invisible.
 */
const REST = { opacity: 1, scale: 1, y: 0 };
const INSTANT = { duration: 0 };

const loop = (delay: number, reduce: boolean) =>
  reduce ? { duration: 0 } : { duration: CYCLE, delay, repeat: Infinity, ease: "easeInOut" as const };

function RepostingDiagram({ reduce }: { reduce: boolean }) {
  return (
    <div className="flex h-full flex-col items-center gap-5 sm:grid sm:grid-cols-[1fr_44px_auto_44px_1.7fr] sm:gap-3">
      <div className="flex w-24 flex-col items-center sm:w-auto">
        <motion.div
          animate={reduce ? REST : { y: [0, -8, 0] }}
          transition={reduce ? INSTANT : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          className="w-full max-w-[118px]"
        >
          <ClipPoster reel={reels[2]} sizes="118px" />
        </motion.div>
        <p className="label mt-3 text-center text-mute">Your edit</p>
      </div>
      <div className="flow-x hidden sm:block" aria-hidden />
      <div className="flex flex-col items-center gap-2 sm:gap-3">
        <motion.span
          animate={reduce ? REST : { scale: [0.85, 1, 1, 0.85], opacity: [0, 1, 1, 0] }}
          transition={reduce ? INSTANT : { duration: CYCLE, times: [0, 0.1, 0.88, 1], repeat: Infinity, ease: "easeOut" }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-signal px-3 py-1.5 text-[0.8rem] font-semibold text-ink"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
          Approved
        </motion.span>
        <span className="label text-dim">by you</span>
      </div>
      <div className="flow-x hidden sm:block" aria-hidden />
      <div className="w-full">
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              animate={reduce ? REST : { opacity: [0, 1, 1, 0], scale: [0.5, 1, 1, 0.92], y: [14, 0, 0, 0] }}
              transition={reduce ? INSTANT : { ...loop(0.5 + i * 0.12, reduce), times: [0, 0.14, 0.86, 1] }}
            >
              <ClipPoster reel={reels[2]} platform={(["instagram", "tiktok", "shorts"] as const)[i % 3]} sizes="64px" />
            </motion.div>
          ))}
        </div>
        <p className="label mt-3 text-center text-mute sm:text-left">Identical clips, posted across clipper pages</p>
      </div>
    </div>
  );
}

function CreativeDiagram({ reduce }: { reduce: boolean }) {
  // Every tile is a different clip: two rows when there are enough of them, else one.
  const takes = reels.length >= 8 ? reels.slice(0, 8) : reels.slice(0, 4);
  return (
    <div className="flex h-full flex-col gap-6 sm:grid sm:grid-cols-[1fr_44px_1.6fr] sm:items-center sm:gap-3">
      <div>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-ink">
          <div className="absolute inset-x-[8%] bottom-[22%] top-[25%] flex items-end gap-[3%]" aria-hidden>
            {Array.from({ length: 18 }).map((_, i) => (
              <span key={i} className="wave-bar flex-1 rounded-full bg-bone/25" style={{ height: `${25 + ((i * 47) % 70)}%`, animationDelay: `${(i % 6) * 0.1}s` }} />
            ))}
          </div>
          {!reduce && (
            <motion.span
              aria-hidden
              className="absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-signal/25 to-transparent"
              animate={{ left: ["-25%", "100%"] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
            />
          )}
          <span className="absolute inset-x-[6%] bottom-[10%] h-1 rounded-full bg-bone/10">
            <span className="playhead absolute -top-1 h-3 w-0.5 bg-signal" />
          </span>
        </div>
        <p className="label mt-3 text-mute">Raw footage + your guidelines</p>
      </div>
      <div className="flow-x hidden sm:block" aria-hidden />
      <div>
        <div className="grid grid-cols-4 gap-2">
          {takes.map((reel, i) => (
            <motion.div
              key={reel.id}
              animate={reduce ? REST : { opacity: [0, 1, 1, 0], y: [16, 0, 0, -6] }}
              transition={reduce ? INSTANT : { ...loop(0.3 + i * 0.16, reduce), times: [0, 0.16, 0.84, 1] }}
            >
              <ClipPoster reel={reel} platform="own" sizes="64px" />
            </motion.div>
          ))}
        </div>
        <p className="label mt-3 text-mute">Every clipper cuts their own take</p>
      </div>
    </div>
  );
}

function EndToEndDiagram({ reduce, steps }: { reduce: boolean; steps: string[] }) {
  const per = 0.55;
  const total = steps.length * per + 1.2;
  return (
    <div className="relative mx-auto h-full max-w-md">
      <span aria-hidden className="flow-y absolute bottom-3 left-[11px] top-3" />
      <ol className="relative space-y-3.5">
        {steps.map((s, i) => (
          <motion.li
            key={s}
            animate={reduce ? REST : { opacity: [0.3, 1, 1, 0.3] }}
            transition={reduce ? INSTANT : { duration: total, delay: i * per, times: [0, 0.08, 0.7, 1], repeat: Infinity }}
            className="flex items-center gap-4"
          >
            <span className="relative z-10 grid h-[23px] w-[23px] shrink-0 place-items-center rounded-full border border-signal bg-ink">
              <motion.span
                className="h-2 w-2 rounded-full bg-signal"
                animate={reduce ? REST : { scale: [0.4, 1.4, 1, 0.4] }}
                transition={reduce ? INSTANT : { duration: total, delay: i * per, times: [0, 0.08, 0.2, 1], repeat: Infinity }}
              />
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
  // Looping diagrams are paused on phones and slow devices.
  const lite = useLite();
  const reduce = !!useReducedMotion() || lite;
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
            <div className="relative flex min-h-[340px] items-center overflow-hidden rounded-2xl bg-panel p-6 sm:min-h-[380px] sm:p-10">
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
