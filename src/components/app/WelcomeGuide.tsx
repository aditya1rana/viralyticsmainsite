"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CircleHelp, Play, X } from "lucide-react";
import { clipperType } from "@/app/clipperFonts";
import { GUIDE_STEPS } from "@/lib/guide";
import { useFocusTrap } from "./focus";

const SEEN_KEY = "vx-guide-seen-v1";
const OPEN_EVENT = "vx:open-guide";

/** Button that opens the walkthrough from anywhere in the dashboard. */
export function GuideButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="grid h-11 w-11 place-items-center rounded-full text-mute transition-colors hover:border-bone/30 hover:text-bone"
      aria-label="How Viralytics works"
      title="How Viralytics works"
    >
      <CircleHelp className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
    </button>
  );
}

/** The same, as a button with words, for the guide page. */
export function ReplayGuide() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className="inline-flex h-12 items-center gap-2 rounded-full border border-line-2 px-6 text-[0.9688rem] text-bone transition-colors hover:border-bone/40">
      <Play className="h-4 w-4" aria-hidden /> Replay the walkthrough
    </button>
  );
}

const subscribe = () => () => {};

/**
 * Walkthrough for new clippers. Opens by itself only for someone who hasn't connected an account,
 * joined a campaign or sent a clip yet, once per browser; the help button opens it any time.
 */
export function WelcomeGuide({ name, isNew }: { name: string; isNew: boolean }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [dismissed, setDismissed] = useState(false);
  const [forced, setForced] = useState(false);
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);

  const firstVisit = isNew && hydrated && !dismissed && !localStorage.getItem(SEEN_KEY);
  const open = forced || firstVisit;

  const close = useCallback(() => {
    localStorage.setItem(SEEN_KEY, "1");
    setDismissed(true);
    setForced(false);
    setStep(0);
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setStep(0);
      setForced(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setStep((s) => Math.min(GUIDE_STEPS.length - 1, s + 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useFocusTrap(dialog, open, close);

  const s = GUIDE_STEPS[step];
  const last = step === GUIDE_STEPS.length - 1;

  // Portalled to <body>: the sticky top bar uses backdrop-filter, which would trap a fixed overlay.
  if (!hydrated) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={`${clipperType} vx-dash fixed inset-0 z-[90] grid items-end bg-black/70 backdrop-blur-sm sm:place-items-center sm:p-4`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <motion.div
            ref={dialog}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="guide-title"
            className="vx-app relative w-full overflow-hidden rounded-t-[22px] !bg-panel pb-[env(safe-area-inset-bottom)] outline-none sm:max-w-[540px] sm:rounded-[22px]"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-3 pl-6 pr-3 pt-3">
              <div className="flex flex-1 gap-1" aria-hidden>
                {GUIDE_STEPS.map((_, i) => (
                  <span key={i} className="h-[3px] flex-1 bg-panel-3">
                    <span className={`block h-full origin-left bg-signal transition-transform duration-500 ease-[var(--ease-out-expo)] ${i <= step ? "" : "scale-x-0"}`} />
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={close}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-mute transition-colors hover:border-bone/30 hover:text-bone"
                aria-label="Close"
              >
                <X className="h-4 w-4" strokeWidth={2} aria-hidden />
              </button>
            </div>
            <div className="px-6 pb-6 pt-4">
              <p className="text-[0.9rem] text-mute">
                {step === 0 ? `Welcome, ${name}. Here's how it works.` : `Step ${step + 1} of ${GUIDE_STEPS.length}`}
              </p>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
                  <h2 id="guide-title" className="display mt-3 text-[2.1rem] text-bone">
                    {s.title}
                  </h2>
                  <p className="mt-4 min-h-[7.5rem] text-[1.0313rem] leading-relaxed text-bone/80">{s.body}</p>
                </motion.div>
              </AnimatePresence>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <Link href="/app/guide" onClick={close} className="hit text-[0.9375rem] text-mute hover:text-bone">
                  Read the full guide
                </Link>
                <div className="flex gap-2">
                  {step > 0 && (
                    <button type="button" onClick={() => setStep(step - 1)} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
                      Back
                    </button>
                  )}
                  {last ? (
                    <Link href={GUIDE_STEPS[0].href} onClick={close} className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
                      Connect my first account
                    </Link>
                  ) : (
                    <button type="button" onClick={() => setStep(step + 1)} className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink hover:bg-ember">
                      Next
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
