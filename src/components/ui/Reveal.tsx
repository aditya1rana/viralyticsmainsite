"use client";

import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const REST = { opacity: "1", transform: "none" };
type From = Partial<typeof REST>;

/** How fast the page is moving, in pixels per millisecond, from the last two scroll steps. */
const scrolled = { y: 0, at: 0, speed: 0 };
const FLING = 1.4;
const speed = () => (performance.now() - scrolled.at < 120 ? scrolled.speed : 0);
let measuring = false;
function measureSpeed() {
  if (measuring) return;
  measuring = true;
  const onScroll = () => {
    const at = performance.now();
    const gap = at - scrolled.at;
    // After a pause there is nothing to compare with yet.
    scrolled.speed = gap < 120 ? Math.abs(window.scrollY - scrolled.y) / Math.max(gap, 4) : 0;
    scrolled.y = window.scrollY;
    scrolled.at = at;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
}

/** Puts something in its "before" state, unseen. */
export function hide(el: Element, from: From) {
  Object.assign((el as HTMLElement).style, from);
}

/**
 * Plays it from there to normal, in seconds. The browser's own animation, on opacity and transform only, so it
 * stays smooth while the page is being scrolled and leaves nothing behind on the element.
 */
export function playIn(el: Element, from: From, { duration, delay = 0, ease = EASE }: { duration: number; delay?: number; ease?: string }) {
  const keys = Object.keys(from) as (keyof From)[];
  // First of all it is visible again, whatever happens to the move.
  for (const k of keys) (el as HTMLElement).style[k] = "";
  const lite = document.documentElement.classList.contains("lite");
  // Flung past: it is simply there. Nobody sees the move, and this is when a phone has the most to do.
  if (lite && speed() > FLING) return;
  // Otherwise phones get the same move in half the time. In one column things arrive one by one, so less waiting too.
  const s = lite ? 500 : 1000;
  el.animate([from, Object.fromEntries(keys.map((k) => [k, REST[k]]))], { duration: duration * s, delay: delay * (lite ? 300 : 1000), easing: ease, fill: "backwards" });
}

type Watched = { arm: () => void; show: () => void; armBelow: number; armed: boolean; done: () => void };
/** One observer per margin for the whole page, instead of one per element: a phone checks them all on every frame. */
const watchers = new Map<string, { io: IntersectionObserver; items: Map<Element, Watched> }>();

function watch(el: Element, margin: string, item: Watched) {
  let w = watchers.get(margin);
  if (!w) {
    const items = new Map<Element, Watched>();
    measureSpeed();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const it = items.get(e.target);
          if (!it) continue;
          const r = e.boundingClientRect;
          // No size: inside a section the browser hasn't drawn yet, so far from the screen.
          const below = r.top > window.innerHeight + it.armBelow || (!r.width && !r.height);
          if (!e.isIntersecting && (it.armed || below)) {
            if (!it.armed) it.arm();
            it.armed = true;
            continue;
          }
          io.unobserve(e.target);
          items.delete(e.target);
          it.done();
          if (it.armed) it.show();
        }
      },
      { rootMargin: margin },
    );
    watchers.set(margin, (w = { io, items }));
  }
  const { io, items } = w;
  items.set(el, item);
  io.observe(el);
  return () => {
    if (!items.delete(el)) return;
    io.unobserve(el);
    // Never leave it hidden if the page is kept and shown again.
    if (item.armed) item.show();
  };
}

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
  const done = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || done.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return watch(el, margin, { arm: () => arm(el), show: () => show(el), armBelow, armed: false, done: () => (done.current = true) });
    // Runs once on mount: the arm/show callbacks are fixed for an element's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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
  const from = { opacity: "0", transform: `translateY(${y}px)` };
  useScrollReveal(ref, (el) => hide(el, from), (el) => playIn(el, from, { duration: 0.9, delay }));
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

const WORD_FROM = { transform: "translateY(105%)" };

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
    (el) => el.querySelectorAll("[data-w]").forEach((w) => hide(w, WORD_FROM)),
    (el) => el.querySelectorAll("[data-w]").forEach((w, i) => playIn(w, WORD_FROM, { duration: 1, delay: delay + i * 0.06 })),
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
