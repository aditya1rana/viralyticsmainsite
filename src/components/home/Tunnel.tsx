"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The hero's flying frames. They animate in CSS; this only pauses them while the hero is off
 * screen or the tab is hidden, so scrolling the rest of the page doesn't pay for them.
 */
export function Tunnel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let onScreen = true;
    const update = () => el.classList.toggle("paused", !onScreen || document.visibilityState !== "visible");
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className="tunnel pointer-events-none absolute inset-0 -z-10">
      {children}
    </div>
  );
}
