"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PlatformIcon, type Platform } from "@/components/brand/PlatformIcon";
import { reelSrc, reels } from "@/content/reels";

type Row = { p: Platform; w: number; final: "Approved" | "Not eligible" };

const ROWS: Row[] = [
  { p: "instagram", w: 82, final: "Approved" },
  { p: "tiktok", w: 64, final: "Approved" },
  { p: "shorts", w: 46, final: "Approved" },
  { p: "instagram", w: 55, final: "Approved" },
  { p: "tiktok", w: 0, final: "Not eligible" },
];
const STEP_MS = 1300;
/** Ticks per loop: rows arrive one per tick, each is reviewed one tick later, then a short hold. */
const LOOP = ROWS.length + 4;
const ease = [0.16, 1, 0.3, 1] as const;

const pill = {
  Approved: "bg-[#3ddc84]/10 text-[#3ddc84]",
  "In review": "bg-flare/10 text-flare",
  "Not eligible": "bg-bone/[0.08] text-mute",
} as const;

/**
 * Illustrative campaign tracker that plays out a review cycle on a loop:
 * submissions arrive, eligible views fill in, and each one is reviewed.
 * The board never empties: a new round starts with two clips already in. Runs only while visible; shows the
 * finished state for reduced motion.
 */
export function TrackerDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const reduce = useReducedMotion();
  // Starts on the finished board, so a phone (or anyone mid-scroll) never meets an empty tracker.
  const [tick, setTick] = useState(LOOP - 1);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = window.setInterval(() => setTick((t) => (t + 1 >= LOOP ? 2 : t + 1)), STEP_MS);
    return () => clearInterval(id);
  }, [inView, reduce]);

  const t = reduce ? LOOP - 1 : tick;
  const arrived = ROWS.filter((_, i) => t > i).length;
  const reviewed = ROWS.filter((_, i) => t > i + 1);
  const approved = reviewed.filter((r) => r.final === "Approved").length;
  const platforms = new Set(ROWS.slice(0, arrived).map((r) => r.p)).size;

  return (
    <div
      ref={ref}
      className="border-t border-line-2"
    >
      <div className="flex items-center justify-between border-b border-line py-4">
        <div className="flex items-center gap-3">
          <span className="label text-mute">Campaign tracker</span>
          <span className="label flex items-center gap-1.5 text-go">
            <span className="rec-dot green !h-1.5 !w-1.5" aria-hidden /> Live
          </span>
        </div>
        <span className="label text-mute">Illustration</span>
      </div>

      {/* Summary counters, driven by the rows below */}
      <div className="grid grid-cols-3 border-b border-line">
        {[
          { k: "Submissions", v: arrived },
          { k: "Platforms", v: platforms },
          { k: "Approved", v: approved },
        ].map((s, i) => (
          <div key={s.k} className={`py-5 ${i ? "border-l border-line pl-4 sm:pl-6" : ""}`}>
            <p className="label text-mute">{s.k}</p>
            <div className="relative mt-2 h-10 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={s.v}
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.45, ease }}
                  className="display text-[2.4rem] leading-10 text-bone tabular-nums"
                >
                  {s.v}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-4">
        <div className="label grid grid-cols-[1fr_auto] gap-4 border-b border-line pb-3 text-mute sm:grid-cols-[150px_1fr_110px]">
          <span>Submission</span>
          <span className="hidden sm:block">Eligible views</span>
          <span className="text-right">Status</span>
        </div>
        <ul className="min-h-[310px]">
          {ROWS.map((r, i) => {
            const here = t > i;
            const done = t > i + 1;
            const status = done ? r.final : "In review";
            return (
              <motion.li
                key={i}
                initial={false}
                animate={{ opacity: here ? 1 : 0, x: here ? 0 : -16 }}
                transition={{ duration: 0.5, ease }}
                className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-line py-2.5 last:border-0 sm:grid-cols-[150px_1fr_110px]"
              >
                <span className="flex items-center gap-3">
                  <span className="relative block h-11 w-[25px] shrink-0 overflow-hidden rounded-[5px] bg-panel-2">
                    <Image src={reelSrc(reels[i]).poster} alt="" fill sizes="32px" className="object-cover" />
                  </span>
                  <PlatformIcon name={r.p} className="h-4 w-4 text-bone/80" />
                  <span className="label text-mute">Clip {i + 1}</span>
                </span>
                <span className="hidden h-[3px] overflow-hidden rounded-full bg-bone/10 sm:block" aria-hidden>
                  <motion.span
                    className="block h-full origin-left rounded-full bg-signal"
                    style={{ width: `${r.w}%` }}
                    initial={false}
                    animate={{ scaleX: here ? 1 : 0 }}
                    transition={{ duration: here ? 1.6 : 0.3, ease }}
                  />
                </span>
                <span className="relative h-7 w-[104px] justify-self-end overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={status}
                      initial={{ y: 12, opacity: 0, scale: 0.9 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={{ y: -12, opacity: 0 }}
                      transition={{ duration: 0.35, ease }}
                      className={`label absolute right-0 top-0 inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 ${pill[status]}`}
                    >
                      {status === "In review" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-flare" aria-hidden />}
                      {status}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </motion.li>
            );
          })}
        </ul>
      </div>
      <p className="border-t border-line py-4 text-sm text-mute">Illustrative interface. Budgets, CPM rates, minimum views, payout caps and eligibility rules are set per campaign.</p>
    </div>
  );
}
