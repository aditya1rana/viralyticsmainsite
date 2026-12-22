"use client";

import { useEffect, type RefObject } from "react";

/** Keeps `data-more` on a sideways-scrolling strip: which edges have more behind them (see .edge-fade). */
export function useEdgeFade(ref: RefObject<HTMLElement | null>, onMove?: (progress: number) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const more = [el.scrollLeft > 4 && "start", el.scrollLeft < max - 4 && "end"].filter(Boolean).join(" ");
      if (more) el.dataset.more = more;
      else delete el.dataset.more;
      onMove?.(max > 4 ? el.scrollLeft / max : 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [ref, onMove]);
}
