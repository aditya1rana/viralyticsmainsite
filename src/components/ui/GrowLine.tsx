"use client";

import { motion, useReducedMotion } from "motion/react";

/** Short orange rule that draws itself in when it enters the viewport. */
export function GrowLine({ className = "h-[2px] w-5 bg-signal" }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className={`block origin-left ${className}`}
      initial={reduce ? false : { scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
    />
  );
}
