"use client";

import { useEffect, type RefObject } from "react";

/**
 * How far an element has been scrolled through, from 0 to 1: 0 when its top meets `from` of the screen's height,
 * 1 when its bottom meets `to`. It only listens while the element is near the screen, reads its place once per
 * frame, and reports only changes, so the rest of the page scrolls without paying for it.
 * `onChange` must keep its identity (useCallback).
 */
export function useScrollProgress(ref: RefObject<Element | null>, from: number, to: number, onChange: (progress: number) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let last = -1;
    const read = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const screen = document.documentElement.clientHeight;
      const span = box.height + (from - to) * screen;
      const p = span > 0 ? Math.min(1, Math.max(0, (from * screen - box.top) / span)) : 0;
      if (p !== last) onChange((last = p));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    // It reads once more on the way out, so a fast swipe past still ends at exactly 0 or 1.
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          window.addEventListener("scroll", ask, { passive: true });
          window.addEventListener("resize", ask);
        } else {
          window.removeEventListener("scroll", ask);
          window.removeEventListener("resize", ask);
        }
        ask();
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [ref, from, to, onChange]);
}
