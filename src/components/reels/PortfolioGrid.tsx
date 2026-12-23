"use client";

import { useEffect, useRef, useState } from "react";
import { HoverClip } from "@/components/reels/HoverClip";
import type { Reel } from "@/content/reels";

/**
 * The portfolio wall: every clip shows its poster; pointing at one (or tapping it on a phone) plays it,
 * muted and looping, in place. Only the clip being watched ever loads its video, and only one plays at a time.
 * The columns follow the count so no row is left half empty: 6, 12… clips run six across (three on a tablet);
 * with 5, 9, 13… the first one is shown large (two columns by two rows); anything else runs four across.
 */
export function PortfolioGrid({
  reels,
  columns,
  label = "name",
  sizes,
  rail = false,
  className = "",
}: {
  reels: Reel[];
  /** Grid column classes, to override the count-based layout (a small visual, say). */
  columns?: string;
  label?: "name" | "icon";
  sizes?: string;
  /** On a phone, one swipeable row instead of a stack; the clip in the middle plays by itself. */
  rail?: boolean;
  className?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  // The row's middle clip stays the big one after the row leaves the screen. Scrolling past must not resize all of them.
  const [middle, setMiddle] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!rail || !el || !window.matchMedia("(max-width: 639px)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A clip counts as "in the middle" when it covers the centre line of the screen.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.reel!;
          setActive((a) => (e.isIntersecting ? id : a === id ? null : a));
          setMiddle((m) => (e.isIntersecting ? id : (m ?? (el.firstElementChild as HTMLElement).dataset.reel!)));
        }
      },
      { rootMargin: "-20% -49% -20% -49%" },
    );
    for (const li of el.children) io.observe(li);
    return () => io.disconnect();
  }, [rail]);

  const sixes = reels.length % 6 === 0;
  const feature = !columns && !sixes && reels.length % 4 === 1;
  const cols = columns ?? (sixes ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" : "grid-cols-2 sm:grid-cols-4");

  return (
    <ul
      ref={list}
      className={`${
        rail
          ? "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[19vw] [scrollbar-width:none] sm:mx-0 sm:grid sm:gap-4 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
          : "grid gap-3 sm:gap-4"
      } ${cols} ${className}`}
    >
      {reels.map((r, i) => {
        const big = feature && i === 0;
        return (
          <li
            key={r.id}
            data-reel={r.id}
            className={`${big ? "col-span-2 sm:row-span-2" : ""} ${rail ? "w-[62vw] shrink-0 snap-center transition-[scale,opacity] duration-500 ease-[var(--ease-out-expo)] sm:w-auto" : ""} ${
              rail && middle && (active ?? middle) !== r.id ? "max-sm:scale-[0.93] max-sm:opacity-60" : ""
            }`}
          >
            <HoverClip
              reel={r}
              active={active === r.id}
              onActiveChange={(on) => setActive((a) => (on ? r.id : a === r.id ? null : a))}
              label={label}
              frameClassName={big ? "aspect-[2/3] sm:aspect-auto sm:h-full" : "aspect-[9/16]"}
              sizes={
                sizes ?? (big ? "(min-width: 1024px) 440px, (min-width: 640px) 50vw, 100vw" : `(min-width: 1024px) 220px, (min-width: 640px) 33vw, ${rail ? "62vw" : "50vw"}`)
              }
            />
          </li>
        );
      })}
    </ul>
  );
}
