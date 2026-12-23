"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Check, Link2, MousePointer2 } from "lucide-react";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { reelSrc, reels } from "@/content/reels";

const STEP_MS = 4600;
const ease = [0.16, 1, 0.3, 1] as const;

const STEPS = [
  { t: "Sign in with Discord or Google", d: "It's free. Not in the Discord server yet? Join it first: that's where campaigns run." },
  { t: "Connect your pages", d: "Type your handle, put the short code we give you in your bio, and we confirm the page is yours." },
  { t: "Post clips from a campaign", d: "Pick a live campaign, read the brief, and post your clips on your connected pages." },
  { t: "Submit the link, get paid", d: "Paste each video link. Approved views are tracked and paid at the campaign's rate." },
];

/**
 * "How it works" as a player: four steps that advance on their own while on screen, each with a
 * small scene of what actually happens. Clicking a step jumps to it and holds there.
 */
export function StepsPlayer() {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.35 });
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const auto = inView && !held && !reduce;

  useEffect(() => {
    if (!auto) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(id);
  }, [auto, step]);

  return (
    <div ref={root} className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center lg:gap-14">
      <ol className="border-t border-line lg:col-span-5">
        {STEPS.map((s, i) => {
          const on = i === step;
          return (
            <li key={s.t}>
              <button
                type="button"
                onClick={() => {
                  setStep(i);
                  setHeld(true);
                }}
                aria-current={on ? "step" : undefined}
                className="group relative w-full border-b border-line py-4 text-left sm:py-5"
              >
                <div className="flex items-baseline gap-4">
                  <span className={`display w-6 text-[1.4rem] tabular-nums transition-colors ${on ? "text-signal" : "text-dim group-hover:text-mute"}`}>{i + 1}</span>
                  <div>
                    <h3 className={`wide text-[1.25rem] font-semibold transition-[color,translate] duration-300 sm:text-[1.5rem] ${on ? "text-bone" : "text-mute group-hover:translate-x-1 group-hover:text-bone"}`}>{s.t}</h3>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.p
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.35, ease }}
                          className="overflow-hidden leading-relaxed text-mute"
                        >
                          {/* Room for the longest one on a phone, so the page below never shifts as steps change. */}
                          <span className="block pt-1.5 max-sm:min-h-[calc(3lh+0.375rem)]">{s.d}</span>
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
                {/* Time left on this step */}
                {on && auto && (
                  <motion.span
                    key={`bar-${step}`}
                    aria-hidden
                    className="absolute inset-x-0 -bottom-px h-[2px] origin-left bg-signal"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: STEP_MS / 1000, ease: "linear" }}
                  />
                )}
              </button>
            </li>
          );
        })}
      </ol>

      {/* Above the list on a phone, so tapping a step shows its scene without scrolling. */}
      <div className="relative -mx-4 h-[340px] sm:mx-0 sm:h-[440px] max-lg:order-first lg:col-span-7">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_55%_at_50%_50%,rgba(255,90,31,0.2),transparent_100%)]" />
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            className="absolute inset-0 grid grid-cols-1 place-items-center p-6 sm:p-10"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease }}
          >
            {step === 0 && <SignInScene />}
            {step === 1 && <VerifyScene />}
            {step === 2 && <PostScene />}
            {step === 3 && <PaidScene />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** A pointer glides to the Discord button and presses it; the account appears. */
function SignInScene() {
  return (
    <div className="relative w-full max-w-[340px]">
      <motion.div
        className="flex h-14 items-center justify-center gap-3 rounded-2xl bg-[#5865F2] text-[1.0625rem] font-medium text-white"
        animate={{ scale: [1, 1, 0.96, 1] }}
        transition={{ duration: 1.6, times: [0, 0.55, 0.62, 0.72] }}
      >
        <DiscordMark className="h-5 w-5" /> Sign in with Discord
      </motion.div>
      <motion.div
        aria-hidden
        className="absolute inset-0"
        initial={{ transform: "translate(92%, 190%)", opacity: 0 }}
        animate={{ transform: "translate(58%, 48%)", opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.6, ease, opacity: { times: [0, 0.1, 0.85, 1], duration: 1.9 } }}
      >
        <MousePointer2 className="h-6 w-6 fill-bone text-ink" />
      </motion.div>
      <motion.div
        className="mt-5 flex items-center gap-3 rounded-2xl border border-line-2 bg-ink/70 p-3.5"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.35, duration: 0.5, ease }}
      >
        <span className="grid h-10 w-10 place-items-center rounded-full bg-signal text-[0.95rem] font-semibold text-ink">Y</span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.95rem] text-bone">Signed in</p>
          <p className="text-[0.8125rem] text-mute">@you, in the Viralytics server</p>
        </div>
        <Check className="h-5 w-5 text-[#3ddc84]" />
      </motion.div>
    </div>
  );
}

const CODE = "VX-4K9Q";

/** The short code types itself into a bio, then the page turns verified. */
function VerifyScene() {
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTyped((n) => (n < CODE.length ? n + 1 : n)), 130);
    return () => clearInterval(id);
  }, []);
  const done = typed === CODE.length;
  return (
    <div className="w-full max-w-[360px] rounded-[24px] border border-line-2 bg-ink/80 p-5">
      <div className="flex items-center gap-3.5">
        <span className="h-14 w-14 rounded-full bg-gradient-to-br from-ember to-signal p-[2px]">
          <span className="block h-full w-full rounded-full bg-panel-2" />
        </span>
        <div>
          <p className="flex items-center gap-1.5 text-[1rem] text-bone">
            @yourpage
            <AnimatePresence>
              {done && (
                <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.5, type: "spring", stiffness: 420, damping: 18 }}>
                  <BadgeCheck className="h-[18px] w-[18px] text-signal" />
                </motion.span>
              )}
            </AnimatePresence>
          </p>
          <p className="text-[0.8125rem] text-mute">12.4K followers</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl bg-panel px-3.5 py-3 text-[0.9rem] leading-relaxed text-mute">
        clips daily ✂️ podcasts + streams
        <br />
        <span className="font-mono text-bone">
          {CODE.slice(0, typed)}
          {!done && <span className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-signal" />}
        </span>
      </div>
      <motion.div
        className="mt-4 flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5 text-[0.875rem]"
        animate={done ? { borderColor: "rgba(61,220,132,0.45)" } : {}}
        transition={{ delay: 0.5 }}
      >
        <span className="text-mute">Viralytics check</span>
        <span className={done ? "text-[#3ddc84]" : "text-dim"}>{done ? "Page is yours" : "Looking for the code…"}</span>
      </motion.div>
    </div>
  );
}

/** One clip goes out to the three platforms. */
function PostScene() {
  const targets = [
    { name: "instagram", label: "Reels", x: -112, r: -8 },
    { name: "tiktok", label: "TikTok", x: 0, r: 0 },
    { name: "shorts", label: "Shorts", x: 112, r: 8 },
  ] as const;
  return (
    <div className="relative flex h-full w-full max-w-[420px] flex-col items-center justify-center">
      <div className="relative h-[224px] w-full">
        {targets.map((t, i) => (
          <motion.div
            key={t.name}
            className="absolute left-1/2 top-0 -ml-[60px] h-[213px] w-[120px] overflow-hidden rounded-[14px] bg-panel-2"
            initial={{ x: 0, rotate: 0, y: 10, opacity: 0.6 }}
            animate={{ x: t.x, rotate: t.r, y: 0, opacity: 1 }}
            transition={{ delay: 0.25 + i * 0.12, duration: 0.8, ease }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={reelSrc(reels[3]).poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-ink/90 to-transparent p-2.5 pt-8 text-[0.78rem] text-bone">
              <PlatformIcon name={t.name} className="h-3.5 w-3.5" /> {t.label}
            </div>
            <motion.span
              className="absolute right-2 top-2 rounded-full bg-[#3ddc84] px-1.5 py-0.5 text-[0.65rem] font-semibold text-ink"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.1 + i * 0.15, type: "spring", stiffness: 500, damping: 20 }}
            >
              Posted
            </motion.span>
          </motion.div>
        ))}
      </div>
      <p className="mt-5 text-center text-[0.95rem] text-mute">Same clip, your own pages, three platforms.</p>
    </div>
  );
}

/** A submitted link goes from review to approved to paid. */
function PaidScene() {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const a = window.setTimeout(() => setStage(1), 900);
    const b = window.setTimeout(() => setStage(2), 2100);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  const status = ["In review", "Approved", "Approved"][stage];
  return (
    <div className="w-full max-w-[380px] space-y-3">
      <div className="flex items-center gap-3 rounded-2xl border border-line-2 bg-ink/80 p-3.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-panel-2">
          <Link2 className="h-[18px] w-[18px] text-mute" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9rem] text-bone">tiktok.com/@yourpage/video/73…</p>
          <p className="text-[0.8rem] text-mute">48,200 views</p>
        </div>
        <motion.span
          key={status}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium ${stage === 0 ? "bg-[#f5b301]/15 text-[#f5b301]" : "bg-[#3ddc84]/15 text-[#3ddc84]"}`}
        >
          {status}
        </motion.span>
      </div>
      <AnimatePresence>
        {stage === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease }}
            className="rounded-2xl border border-signal/40 bg-signal/10 p-4"
          >
            <p className="text-[0.85rem] text-mute">Payout</p>
            <p className="display mt-1 text-[2.4rem] leading-none tabular-nums text-signal">$72.30</p>
            <p className="mt-2 text-[0.8125rem] text-mute">48,200 approved views at $1.50 per 1,000</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DiscordMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.6 0L8.6 3a19.5 19.5 0 0 0-4.9 1.4C.6 9 -.3 13.5.1 18a19.7 19.7 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4c-.7.4-1.3.7-2 1l1.3 2.1a19.6 19.6 0 0 0 6-3c.5-5.2-.8-9.7-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z" />
    </svg>
  );
}
