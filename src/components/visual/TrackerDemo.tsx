"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { PlatformIcon, type Platform } from "@/components/brand/PlatformIcon";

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
  "Not eligible": "bg-bone/[0.06] text-dim",
} as const;

/**
 * Illustrative campaign tracker that plays out a review cycle on a loop:
 * submissions arrive, eligible views fill in, and each one is reviewed.
 * Runs only while visible; shows the finished state for reduced motion.
 */
export function TrackerDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % LOOP), STEP_MS);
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
      className="overflow-hidden rounded-3xl border border-line bg-panel shadow-[0_40px_120px_-40px_rgba(255,90,31,0.25)]"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-bone/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-bone/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-bone/15" />
          </span>
          <span className="label text-mute">Campaign tracker</span>
          <span className="label flex items-center gap-1.5 text-[#3ddc84]">
            <span className="rec-dot green !h-1.5 !w-1.5" aria-hidden /> Live
          </span>
        </div>
        <span className="label rounded-full border border-line-2 px-2.5 py-1 text-dim">Illustration</span>
      </div>

      {/* Summary counters, driven by the rows below */}
      <div className="grid grid-cols-3 gap-px bg-line">
        {[
          { k: "Submissions", v: arrived },
          { k: "Platforms", v: platforms },
          { k: "Approved", v: approved },
        ].map((s) => (
          <div key={s.k} className="bg-panel px-5 py-5">
            <p className="label text-dim">{s.k}</p>
            <div className="relative mt-2 h-8 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={s.v}
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.45, ease }}
                  className="display text-[1.7rem] leading-8 text-bone tabular-nums"
                >
                  {s.v}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>

      <div className="p-5">
        <div className="label grid grid-cols-[1fr_auto] gap-4 border-b border-line pb-3 text-dim sm:grid-cols-[150px_1fr_110px]">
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
                className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-line py-3.5 last:border-0 sm:grid-cols-[150px_1fr_110px]"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-bone/[0.06] text-bone/80">
                    <PlatformIcon name={r.p} className="h-3.5 w-3.5" />
                  </span>
                  <span className="h-2 w-16 rounded-full bg-bone/10" aria-hidden />
                </span>
                <span className="hidden h-1.5 overflow-hidden rounded-full bg-bone/[0.06] sm:block" aria-hidden>
                  <motion.span
                    className="block h-full origin-left rounded-full bg-gradient-to-r from-blood to-signal"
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
      <p className="border-t border-line px-5 py-4 text-sm text-dim">
        Illustrative interface. Budgets, CPM rates, minimum views, payout caps and eligibility rules are set per campaign.
      </p>
    </div>
  );
}
