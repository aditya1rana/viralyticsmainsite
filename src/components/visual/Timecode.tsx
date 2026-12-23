"use client";

import { useEffect, useRef } from "react";
import { setText } from "@/lib/setText";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A running SMPTE-style timecode (24 fps). Updates the DOM directly to avoid re-renders, and only
 * ticks while `running`, so it costs nothing once it's off screen.
 */
export function Timecode({ className = "", running = true }: { className?: string; running?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  // Carries on from where it stopped instead of jumping ahead when it starts again.
  const elapsed = useRef(0);
  useEffect(() => {
    if (!running || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Eight changes a second on phones, all 24 elsewhere: each one redraws the page's first screen.
    const rate = document.documentElement.classList.contains("lite") ? 8 : 24;
    const start = performance.now() - elapsed.current;
    let last = -1;
    const id = window.setInterval(() => {
      elapsed.current = performance.now() - start;
      const frames = Math.floor((elapsed.current / 1000) * 24);
      if (frames === last || !ref.current) return;
      last = frames;
      const s = Math.floor(frames / 24);
      setText(ref.current, `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(frames % 24)}`);
    }, 1000 / rate);
    return () => clearInterval(id);
  }, [running]);
  return (
    <span ref={ref} className={`inline-block tabular-nums [contain:content] ${className}`} aria-hidden>
      00:00:00:00
    </span>
  );
}
