"use client";

import { useEffect } from "react";

/**
 * Dashboard entrances are plain CSS animations that run when their element appears. This holds back the ones
 * that start below the screen, so they play when they're scrolled to instead of unseen. It only rewinds and
 * pauses animations the browser already has: no markup changes, and with no script, everything simply plays.
 * Each `data-dm` element is one group. Under reduced motion there are no animations, so nothing happens.
 */
export function DashMotion() {
  useEffect(() => {
    const root = document.getElementById("main");
    if (!root || typeof document.getAnimations !== "function") return;
    const held = new Map<Element, Animation[]>();

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          held.get(e.target)?.forEach((a) => a.play());
          held.delete(e.target);
        }
      },
      { rootMargin: "0px 0px -7% 0px" },
    );

    const hold = (groups: Element[]) => {
      const below = new Set(groups.filter((g) => !held.has(g) && g.getBoundingClientRect().top > window.innerHeight));
      if (!below.size) return;
      for (const a of document.getAnimations()) {
        const target = (a.effect as KeyframeEffect | null)?.target;
        const group = target?.closest("[data-dm]");
        // Loops (loading lights, live dots) keep going.
        if (!group || !below.has(group) || a.effect?.getTiming().iterations === Infinity) continue;
        a.pause();
        a.currentTime = 0;
        const list = held.get(group);
        if (list) list.push(a);
        else held.set(group, [a]);
      }
      for (const g of below) if (held.has(g)) io.observe(g);
    };

    hold([...root.querySelectorAll("[data-dm]")]);
    const mo = new MutationObserver((records) => {
      const groups: Element[] = [];
      for (const r of records) {
        for (const n of r.addedNodes) {
          if (!(n instanceof Element)) continue;
          if (n.matches("[data-dm]")) groups.push(n);
          groups.push(...n.querySelectorAll("[data-dm]"));
        }
      }
      if (groups.length) hold(groups);
      for (const g of held.keys()) if (!g.isConnected) held.delete(g);
    });
    mo.observe(root, { childList: true, subtree: true });

    // A page printed or saved from the top must not leave out what wasn't scrolled to.
    const all = () => {
      for (const list of held.values()) list.forEach((a) => a.finish());
      held.clear();
    };
    window.addEventListener("beforeprint", all);
    return () => {
      all();
      mo.disconnect();
      io.disconnect();
      window.removeEventListener("beforeprint", all);
    };
  }, []);
  return null;
}
