"use client";

import { useMotionValue, useMotionValueEvent, useSpring } from "motion/react";
import { useCallback, useRef } from "react";
import { processSteps } from "@/content/process";
import { Reveal } from "@/components/ui/Reveal";
import { useScrollProgress } from "@/components/ui/useScrollProgress";
import { useLite } from "@/lib/lite";

/** Six-step process with a scroll-linked progress rail. */
export function ProcessTimeline() {
  const ref = useRef<HTMLOListElement>(null);
  const lite = useLite();
  const rail = useRef<HTMLSpanElement>(null);
  const scrolled = useMotionValue(0);
  const glide = useSpring(scrolled, { stiffness: 120, damping: 30, mass: 0.4 });
  const draw = useCallback((p: number) => {
    if (rail.current) rail.current.style.transform = `scaleY(${p.toFixed(4)})`;
  }, []);
  // A finger is already smooth, so on phones the rail follows it directly; a wheel moves in steps, so it glides.
  const follow = useCallback((p: number) => (lite ? draw(p) : scrolled.set(p)), [lite, draw, scrolled]);
  useScrollProgress(ref, 0.75, 0.55, follow);
  useMotionValueEvent(glide, "change", draw);

  return (
    <ol ref={ref} className="relative grid gap-0">
      {/* rail */}
      <span aria-hidden className="absolute bottom-6 left-[19px] top-6 w-px bg-line-2 md:left-1/2" />
      <span
        ref={rail}
        aria-hidden
        style={{ transform: "scaleY(0)" }}
        className="absolute bottom-6 left-[19px] top-6 w-px origin-top bg-signal motion-reduce:transform-none! md:left-1/2"
      />
      {processSteps.map((s, i) => {
        const right = i % 2 === 1;
        return (
          <Reveal
            as="li"
            key={s.title}
            y={30}
            className="relative grid grid-cols-[40px_1fr] gap-4 py-4 md:grid-cols-2 md:gap-16 md:py-6"
          >
            <span className="relative z-10 grid h-10 w-10 place-items-center rounded-full border border-signal/60 bg-ink transition-colors duration-300 hover:bg-signal md:absolute md:left-1/2 md:top-6 md:-translate-x-1/2">
              <span className="label text-signal transition-colors">{i + 1}</span>
            </span>
            <div className={`${right ? "md:col-start-2" : "md:col-start-1 md:text-right"}`}>
              <div className="group pb-2 pt-1.5">
                <h3 className="wide text-xl font-bold md:text-2xl tracking-[-0.02em] transition-colors group-hover:text-ember">{s.title}</h3>
                <p className="mt-2 text-pretty leading-relaxed text-mute">{s.body}</p>
              </div>
            </div>
          </Reveal>
        );
      })}
    </ol>
  );
}
