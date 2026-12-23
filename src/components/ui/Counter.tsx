"use client";

import { useRef } from "react";
import { setText } from "@/lib/setText";
import { useScrollReveal } from "./Reveal";

const fmt = (n: number, suffix: string, decimals = 0) =>
  `${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

/**
 * A number that shows its real value from the first paint (so a slow phone never sees "0"). When it starts
 * below the screen, it resets to 0 once the page's script runs (unseen, it is off screen) and counts up when
 * scrolled to. Under reduced motion it never moves.
 */
export function Counter({
  to,
  suffix = "",
  duration = 2.2,
  decimals = 0,
  className,
}: {
  to: number;
  suffix?: string;
  duration?: number;
  decimals?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useScrollReveal(
    ref,
    () => setText(text.current, fmt(0, suffix, decimals)),
    () => {
      // A timer, not every frame: 30 new numbers a second, and 15 on phones for half as long, is still a count.
      const lite = document.documentElement.classList.contains("lite");
      const length = duration * (lite ? 550 : 1000);
      const start = performance.now();
      const id = window.setInterval(
        () => {
          const t = Math.min(1, (performance.now() - start) / length);
          setText(text.current, fmt(t < 1 ? to * (1 - 2 ** (-10 * t)) : to, suffix, decimals));
          if (t === 1 || !text.current) clearInterval(id);
        },
        lite ? 66 : 33,
      );
    },
    // Counts from the first visible pixel, and only numbers that start well below the screen ever show 0:
    // one sitting just under the fold (a phone's hero stats) keeps its real value.
    "0px 0px 0px 0px",
    160,
  );

  return (
    <span ref={ref} className={className} aria-label={fmt(to, suffix, decimals)}>
      <span ref={text} aria-hidden className="tabular-nums">
        {fmt(to, suffix, decimals)}
      </span>
    </span>
  );
}
