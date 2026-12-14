"use client";

import { animate, stagger, useInView, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Scroll reveals that never leave content hidden. The server sends everything visible. Once the page's script
 * runs, anything still below the screen is put in its "before" state (unseen: it is off screen) and plays in
 * when it is scrolled to; anything already on screen simply stays. So a slow phone, a slow script or a failed
 * one never shows an empty section. Under reduced motion nothing moves.
 */
export function useScrollReveal<T extends Element>(
  ref: RefObject<T | null>,
  arm: (el: T) => void,
  show: (el: T) => void,
  margin: `${number}px ${number}px ${number}${"px" | "%"} ${number}px` = "0px 0px -60px 0px",
  /** How far below the screen an element must start to be armed; nearer ones just stay as they are. */
  armBelow = 0,
) {
  const reduce = useReducedMotion();
  const armed = useRef(false);
  const inView = useInView(ref, { once: true, margin });

  useEffect(() => {
    const el = ref.current;
    if (reduce || !el || armed.current) return;
    if (el.getBoundingClientRect().top > window.innerHeight + armBelow) {
      armed.current = true;
      arm(el);
    }
    // Runs once on mount: the arm/show callbacks are fixed for an element's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  useEffect(() => {
    const el = ref.current;
    if (inView && armed.current && el) {
      armed.current = false;
      show(el);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);
}

export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
  as = "div",
  load = false,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li" | "section" | "article";
  /**
   * Play once as the page appears, in CSS, instead of when scrolled to. For the first screen: it plays
   * even before the page's script has loaded.
   */
  load?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(
    ref,
    (el) => void animate(el, { opacity: 0, y }, { duration: 0 }),
    (el) => void animate(el, { opacity: 1, y: 0 }, { duration: 0.9, delay, ease: EASE }),
  );
  // One element type for both paths; `li`, `section` and `article` share the div's props here.
  const Tag = as as "div";
  if (load) {
    return (
      <Tag className={`fade-rise ${className ?? ""}`} style={{ "--d": `${delay}s`, "--y": `${y}px` } as CSSProperties}>
        {children}
      </Tag>
    );
  }
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}

/**
 * Each word rises inside its own clip. The space between words sits outside the clip (a space inside an
 * inline-block is dropped at its end), and the clip runs a little below the baseline so g, p and y keep their tails.
 */
const WORD_CLIP = "inline-block overflow-x-visible overflow-y-clip pb-[0.16em] -mb-[0.08em] align-bottom";

/**
 * Splits a headline into words that rise in sequence: once as the page appears (`load`, in CSS, for
 * first-screen headlines) or when the headline is scrolled to. Visible by default either way.
 */
export function StaggerWords({
  text,
  className,
  delay = 0,
  accent,
  load = false,
}: {
  text: string;
  className?: string;
  delay?: number;
  /** Words (exact match) to paint in the signal colour. */
  accent?: string[];
  load?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const words = text.split(" ");
  useScrollReveal(
    ref,
    (el) => void animate(el.querySelectorAll("[data-w]"), { y: "105%" }, { duration: 0 }),
    (el) =>
      void animate(el.querySelectorAll("[data-w]"), { y: "0%" }, { duration: 1, ease: EASE, delay: stagger(0.06, { startDelay: delay }) }),
    "0px 0px -5% 0px",
  );
  return (
    <span ref={load ? undefined : ref} className={className} aria-label={text} role="text">
      {words.map((w, i) => (
        <Fragment key={i}>
          <span aria-hidden className={WORD_CLIP}>
            <span
              data-w
              className={`inline-block ${load ? "word-rise" : ""} ${accent?.includes(w) ? "text-signal" : ""}`}
              style={load ? ({ "--d": `${(delay + i * 0.06).toFixed(2)}s` } as CSSProperties) : undefined}
            >
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </span>
  );
}
