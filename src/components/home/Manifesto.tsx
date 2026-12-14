"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

function Word({ word, progress, range, accent }: { word: string; progress: MotionValue<number>; range: [number, number]; accent: boolean }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className={accent ? "text-signal" : undefined}>
      {word}{" "}
    </motion.span>
  );
}

/** Statement that lights up word-by-word as it scrolls through the viewport. */
export function Manifesto({ text, accent = [] }: { text: string; accent?: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");

  if (reduce) {
    return (
      <p className="display text-balance text-[clamp(1.55rem,4.6vw,4rem)] leading-[1.02]">
        {words.map((w, i) => (
          <span key={i} className={accent.includes(w) ? "text-signal" : undefined}>
            {w}{" "}
          </span>
        ))}
      </p>
    );
  }

  return (
    <p ref={ref} className="display text-balance text-[clamp(1.55rem,4.6vw,4rem)] leading-[1.02]">
      {words.map((w, i) => (
        <Word
          key={i}
          word={w}
          progress={scrollYProgress}
          range={[i / words.length, (i + 1) / words.length]}
          accent={accent.includes(w)}
        />
      ))}
    </p>
  );
}
