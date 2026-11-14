"use client";

import { useEffect, useRef } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

/** A running SMPTE-style timecode (24 fps). Updates the DOM directly to avoid re-renders. */
export function Timecode({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let raf = 0;
    let last = -1;
    const tick = (t: number) => {
      const frames = Math.floor(((t - start) / 1000) * 24);
      if (frames !== last && ref.current) {
        last = frames;
        const s = Math.floor(frames / 24);
        ref.current.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(frames % 24)}`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <span ref={ref} className={`tabular-nums ${className}`} aria-hidden>
      00:00:00:00
    </span>
  );
}
