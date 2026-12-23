"use client";

import { useRef } from "react";
import { hide, playIn, useScrollReveal } from "./Reveal";

const FROM = { transform: "scaleX(0)" };

/** Short orange rule that draws itself in when scrolled to (always drawn until the page's script says otherwise). */
export function GrowLine({ className = "h-[2px] w-5 bg-signal" }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useScrollReveal(ref, (el) => hide(el, FROM), (el) => playIn(el, FROM, { duration: 0.9, delay: 0.1 }));
  return <span ref={ref} aria-hidden className={`block origin-left ${className}`} />;
}
