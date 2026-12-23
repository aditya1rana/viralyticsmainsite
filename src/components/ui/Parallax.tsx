"use client";

import { animate, scroll } from "motion/react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Drifts its children against the scroll for a sense of depth. The browser does it by itself (`.drift` in
 * globals.css), so it never lags behind the finger. Computers whose browser can't yet get the same drift from
 * script; phones without it simply stay still.
 */
export function Parallax({ children, offset = 60, className = "" }: { children: ReactNode; offset?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    // Lite covers phones, slow devices and reduced motion.
    if (!el || CSS.supports("animation-timeline: view()") || document.documentElement.classList.contains("lite")) return;
    return scroll(animate(el, { y: [offset, -offset] }, { ease: "linear" }), { target: el, offset: ["start end", "end start"] });
  }, [offset]);
  return (
    <div ref={ref} className={`drift ${className}`} style={{ "--drift": `${offset}px` } as CSSProperties}>
      {children}
    </div>
  );
}
