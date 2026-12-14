"use client";

import { animate } from "motion/react";
import { useRef } from "react";
import { useScrollReveal } from "./Reveal";

const fmt = (n: number, suffix: string) => `${n.toLocaleString("en-US")}${suffix}`;

/**
 * A number that shows its real value from the first paint (so a slow phone never sees "0"). When it starts
 * below the screen, it resets to 0 once the page's script runs (unseen, it is off screen) and counts up when
 * scrolled to. Under reduced motion it never moves.
 */
export function Counter({
  to,
  suffix = "",
  duration = 2.2,
  className,
}: {
  to: number;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useScrollReveal(
    ref,
    () => {
      if (text.current) text.current.textContent = fmt(0, suffix);
    },
    () =>
      void animate(0, to, {
        duration,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (v) => {
          if (text.current) text.current.textContent = fmt(Math.round(v), suffix);
        },
      }),
    // Counts from the first visible pixel, and only numbers that start well below the screen ever show 0:
    // one sitting just under the fold (a phone's hero stats) keeps its real value.
    "0px 0px 0px 0px",
    160,
  );

  return (
    <span ref={ref} className={className} aria-label={fmt(to, suffix)}>
      <span ref={text} aria-hidden className="tabular-nums">
        {fmt(to, suffix)}
      </span>
    </span>
  );
}
