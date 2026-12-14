"use client";

import { animate, stagger } from "motion/react";
import { Check } from "lucide-react";
import { useRef } from "react";
import { useScrollReveal } from "@/components/ui/Reveal";

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * An open checklist timeline. Shown complete by default; when it starts below the screen, the rail draws down
 * and each step checks in as it is scrolled to.
 */
export function PipelineSteps({ title, steps }: { title: string; steps: string[] }) {
  const list = useRef<HTMLOListElement>(null);
  useScrollReveal(
    list,
    (el) => {
      void animate(el.querySelector("[data-rail]")!, { scaleY: 0 }, { duration: 0 });
      void animate(el.querySelectorAll("li"), { opacity: 0, x: -12 }, { duration: 0 });
    },
    (el) => {
      void animate(el.querySelector("[data-rail]")!, { scaleY: 1 }, { duration: 0.25 * steps.length, ease: "linear" });
      void animate(el.querySelectorAll("li"), { opacity: 1, x: 0 }, { duration: 0.7, ease, delay: stagger(0.25) });
    },
    "0px 0px -40px 0px",
  );

  return (
    <div className="relative">
      <p className="eyebrow flex items-center gap-3 text-mute">
        <span aria-hidden className="h-[2px] w-5 bg-signal" />
        {title}
      </p>
      <ol ref={list} className="relative mt-8">
        <span aria-hidden className="absolute bottom-6 left-[13px] top-6 w-px bg-line-2" />
        <span data-rail aria-hidden className="absolute bottom-6 left-[13px] top-6 w-px origin-top bg-signal" />
        {steps.map((s, i) => (
          <li key={s} className="group relative flex items-center gap-5 border-b border-line py-4 last:border-b-0">
            <span className="relative z-10 grid h-[27px] w-[27px] shrink-0 place-items-center rounded-full border border-signal bg-ink text-signal transition-colors duration-300 group-hover:bg-signal group-hover:text-ink">
              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
            </span>
            <span className="text-[1.05rem] text-bone transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1.5 sm:text-lg">
              {s}
            </span>
            <span className="label ml-auto tabular-nums text-dim transition-colors group-hover:text-signal">
              {String(i + 1).padStart(2, "0")}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
