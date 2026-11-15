"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Pauses CSS animations inside sections that are off screen (see `[data-offscreen]` in
 * globals.css). Browsers keep ticking looping animations even when nobody can see them,
 * which is what made low-end phones lag. Re-scans on every route change.
 */
export function AnimationGate() {
  const pathname = usePathname();
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>("main section, footer");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.removeAttribute("data-offscreen");
          else e.target.setAttribute("data-offscreen", "");
        }
      },
      { rootMargin: "150px 0px" },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [pathname]);
  return null;
}
