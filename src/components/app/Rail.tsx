"use client";

import { useCallback, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEdgeFade } from "./EdgeFade";

/** Horizontal, snap-scrolling row: swiped on phones, with previous and next buttons on wider screens. */
export function Rail({ label, children }: { label: string; children: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<"start" | "middle" | "end" | "fits">("start");
  const onMove = useCallback((p: number) => {
    const el = track.current;
    if (!el) return;
    const fits = el.scrollWidth <= el.clientWidth + 4;
    const share = el.clientWidth / el.scrollWidth;
    if (bar.current) {
      bar.current.style.width = `${share * 100}%`;
      bar.current.style.left = `${p * (1 - share) * 100}%`;
    }
    setAt(fits ? "fits" : p < 0.02 ? "start" : p > 0.98 ? "end" : "middle");
  }, []);
  useEdgeFade(track, onMove);
  const move = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: "smooth" });
  const button = "grid h-11 w-11 place-items-center rounded-full border border-line-2 text-bone transition-[border-color,opacity] hover:border-bone/40 disabled:opacity-30";
  return (
    <div>
      <div
        ref={track}
        role="list"
        aria-label={label}
        className="edge-fade dm-list flex snap-x snap-mandatory gap-5 overflow-x-auto [&>*]:w-[80%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-[calc(50%-10px)] xl:[&>*]:w-[calc(33.333%-14px)]"
      >
        {children}
      </div>
      <div className={`mt-6 flex items-center gap-5 ${at === "fits" ? "hidden" : ""}`}>
        <span aria-hidden className="relative h-[2px] flex-1 bg-line">
          <span ref={bar} className="absolute inset-y-0 left-0 w-1/3 bg-signal" />
        </span>
        <div className="hidden gap-2 sm:flex">
          <button type="button" disabled={at === "start"} onClick={() => move(-1)} aria-label={`Scroll ${label} back`} className={button}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" disabled={at === "end"} onClick={() => move(1)} aria-label={`Scroll ${label} forward`} className={button}>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
