"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Everything in globals.css that loops for ever. */
const LOOPS = ".rec-dot, .playhead, .seg-pulse, .clip-rise, .wave-bar, .footage, .flow-x, .flow-y, .path-draw, .node-ping, .marquee-track, .animate-pulse";

/**
 * Looping decorations rest while they are off screen. Browsers keep counting such loops wherever they are on the
 * page, and on a phone that alone used up most of the time meant for scrolling. The animations themselves are
 * paused; nothing is written to the page, which may still be starting up. Without script they simply keep running.
 */
export function RestLoops() {
  const path = usePathname();
  useEffect(() => {
    // What holds a loop is watched, not the loop itself (it moves).
    const holders = new Map<Element, Element[]>();
    document.querySelectorAll(LOOPS).forEach((el) => {
      const holder = el.parentElement;
      if (holder) holders.set(holder, [...(holders.get(holder) ?? []), el]);
    });
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          for (const el of holders.get(e.target) ?? []) {
            // `subtree` brings in ::before and ::after, where several of these run.
            for (const a of el.getAnimations({ subtree: true })) {
              if (e.isIntersecting) a.play();
              else a.pause();
            }
          }
        }
      },
      { rootMargin: "80px" },
    );
    holders.forEach((_, holder) => io.observe(holder));
    return () => io.disconnect();
  }, [path]);
  return null;
}
