"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";
import { processSteps } from "@/content/process";

/** Six-step process with a scroll-linked progress rail. */
export function ProcessTimeline() {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.75", "end 0.55"] });
  const scale = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

  return (
    <ol ref={ref} className="relative grid gap-0">
      {/* rail */}
      <span aria-hidden className="absolute bottom-6 left-[19px] top-6 w-px bg-line-2 md:left-1/2" />
      <motion.span
        aria-hidden
        style={{ scaleY: reduce ? 1 : scale }}
        className="absolute bottom-6 left-[19px] top-6 w-px origin-top bg-signal md:left-1/2"
      />
      {processSteps.map((s, i) => {
        const right = i % 2 === 1;
        return (
          <motion.li
            key={s.title}
            initial={reduce ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative grid grid-cols-[40px_1fr] gap-5 py-6 md:grid-cols-2 md:gap-16"
          >
            <span className="relative z-10 grid h-10 w-10 place-items-center rounded-full border border-signal/60 bg-ink md:absolute md:left-1/2 md:top-6 md:-translate-x-1/2">
              <span className="label text-signal">0{i + 1}</span>
            </span>
            <div className={`${right ? "md:col-start-2" : "md:col-start-1 md:text-right"}`}>
              <div className="rounded-2xl border border-line bg-panel p-6 transition-colors hover:border-line-2 sm:p-7">
                <p className="label text-dim">Step 0{i + 1}</p>
                <h3 className="wide mt-3 text-2xl font-bold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-3 text-pretty leading-relaxed text-mute">{s.body}</p>
              </div>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
