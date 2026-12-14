"use client";

import { animate } from "motion/react";
import { useRef } from "react";
import { useScrollReveal } from "./Reveal";

/** Short orange rule that draws itself in when scrolled to (always drawn until the page's script says otherwise). */
export function GrowLine({ className = "h-[2px] w-5 bg-signal" }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useScrollReveal(
    ref,
    (el) => void animate(el, { scaleX: 0 }, { duration: 0 }),
    (el) => void animate(el, { scaleX: 1 }, { duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }),
  );
  return <span ref={ref} aria-hidden className={`block origin-left ${className}`} />;
}
