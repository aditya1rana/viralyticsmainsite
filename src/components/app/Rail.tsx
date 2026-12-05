"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Horizontal, snap-scrolling row with previous/next buttons. Children are the slides. */
export function Rail({ label, children }: { label: string; children: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div className="absolute -top-[60px] right-0 flex gap-2">
        <button type="button" onClick={() => move(-1)} aria-label={`Scroll ${label} back`} className="grid h-10 w-10 place-items-center rounded-full border border-line-2 text-bone transition-colors hover:border-bone/40">
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" onClick={() => move(1)} aria-label={`Scroll ${label} forward`} className="grid h-10 w-10 place-items-center rounded-full border border-line-2 text-bone transition-colors hover:border-bone/40">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div
        ref={track}
        role="list"
        aria-label={label}
        className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&>*]:w-[86%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-[calc(50%-8px)] 2xl:[&>*]:w-[calc(33.333%-11px)]"
      >
        {children}
      </div>
    </div>
  );
}
