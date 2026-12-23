"use client";

import { useMotionValue, useMotionValueEvent, useSpring } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { reelPlatform } from "@/components/reels/ClipPoster";
import { useScrollProgress } from "@/components/ui/useScrollProgress";
import { reelSrc, reels } from "@/content/reels";
import { useLite, useSaveData } from "@/lib/lite";
import { setText } from "@/lib/setText";
import { site } from "@/lib/site";

/*
 * What Viralytics does, told by scrolling: one long video runs past a playhead, its best moments are cut
 * out as vertical clips, and the clips multiply into a wall of posts. Everything on screen is a real clip:
 * the filmstrip is frames taken from the reels themselves (public/reels/strip-1.webp, one row per reel in
 * the order of `reels`, four frames each).
 *
 * One function paints the whole scene from the scroll position, writing only transforms and opacity, so
 * React does nothing while scrolling and phones keep up.
 */

/** The five clips cut from the strip, left to right in the fan (indexes into `reels`). */
const CUTS = [1, 2, 3, 5, 4];
const MIDDLE = 2;

/** The filmstrip: plain footage (dimmed) with the five moments spaced along it. */
const LEAD = 6;
const RUN = 4;
const GAP = 2;
type Frame = { reel: number; frame: number; cut: number | null };
const FRAMES: Frame[] = [
  ...Array.from({ length: LEAD }, (_, i) => ({ reel: [0, 0, 4, 4, 5, 0][i], frame: i % RUN, cut: null })),
  ...CUTS.flatMap((reel, cut) => [
    ...Array.from({ length: RUN }, (_, frame) => ({ reel, frame, cut })),
    ...Array.from({ length: GAP }, (_, i) => ({ reel: (reel + 3) % 6, frame: i + 1, cut: null })),
  ]),
  ...Array.from({ length: LEAD }, (_, i) => ({ reel: [0, 2, 2, 4, 1, 0][i], frame: (i + 1) % RUN, cut: null })),
];

// Scroll positions, 0 to 1, where each part happens.
const ROLL = [0.05, 0.5] as const;
const START_FRAME = 3.5;
const END_FRAME = LEAD + (CUTS.length - 1) * (RUN + GAP) + RUN + 1;
const cutAt = (i: number) => ROLL[0] + ((ROLL[1] - ROLL[0]) * (LEAD + i * (RUN + GAP) + RUN / 2 - START_FRAME)) / (END_FRAME - START_FRAME);
const POP = 0.075;
const SPREAD = 0.55;

/** Where each card lands on the wall. `own` places the five clips from the fan, on cells that `wallReel` gives
    the same clip, so no clip ever sits next to itself; the rest are their reposts. */
const WALLS = {
  wide: { cols: 7, rows: 3, own: [9, 15, 10, 11, 19] },
  tall: { cols: 4, rows: 5, own: [6, 9, 15, 5, 10] },
};
const CARDS = 21;
const wallReel = (cell: number, cols: number) => ((cell % cols) * 2 + Math.floor(cell / cols) * 3) % reels.length;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const part = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.1 * Math.pow(t - 1, 3) + 1.1 * Math.pow(t - 1, 2);

/** Sets how visible something is. At nothing it is switched off, so the phone doesn't draw an invisible picture. */
const see = (el: HTMLElement, opacity: number) => {
  el.style.opacity = String(opacity);
  el.style.visibility = opacity > 0.01 ? "" : "hidden";
};

const cardWidth = (w: number, h: number) => (w < 640 ? Math.min(w * 0.4, h * 0.21) : Math.min(w * 0.15, h * 0.27));
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

export function CutScene() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const lines = useRef<(HTMLElement | null)[]>([]);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const runs = useRef<HTMLElement[][]>([]);
  const size = useRef({ w: 0, h: 0 });
  const [tall, setTall] = useState(false);
  const [near, setNear] = useState(false);
  const lite = useLite();
  const saveData = useSaveData();

  const at = useRef(0);
  const scrolled = useMotionValue(0);
  const glide = useSpring(scrolled, { stiffness: 220, damping: 34, mass: 0.35 });

  const paint = useCallback((p: number) => {
    const { w, h } = size.current;
    if (!w || !strip.current) return;
    const phone = w < 640;
    const frameW = phone ? 96 : 128;
    const cardW = cardWidth(w, h);
    const cardH = (cardW * 16) / 9;

    // The strip starts big across the middle, then drops to the bottom as the cutting begins.
    const settle = inOut(part(p, 0.03, 0.13));
    const gone = inOut(part(p, 0.51, 0.6));
    const zoom = mix(phone ? 2.1 : 2.3, 1, settle);
    const stripY = mix(h * 0.06, h * 0.36, settle) + gone * h * 0.24;
    const at = mix(START_FRAME, END_FRAME, part(p, ROLL[0], ROLL[1])) - (1 - part(p, 0, ROLL[0])) * 0.6;
    strip.current.style.transform = `translate3d(${-at * frameW * zoom}px, ${stripY}px, 0) scale(${zoom})`;
    see(strip.current, 1 - gone);

    let flash = 0;
    CUTS.forEach((_, i) => {
      const since = p - cutAt(i);
      if (since > 0) flash = Math.max(flash, 1 - since / 0.035);
      const lifted = since > 0 ? "0.16" : "1";
      runs.current[i]?.forEach((el) => {
        if (el.style.opacity !== lifted) el.style.opacity = lifted;
      });
    });
    if (head.current) {
      head.current.style.transform = `translate3d(0, ${stripY}px, 0) scale(${1 + flash * 1.6}, ${zoom * (1 + flash * 0.25)})`;
      see(head.current, 1 - gone);
    }
    if (clock.current) {
      const s = at * 173;
      setText(clock.current, `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}`);
      clock.current.style.transform = `translate3d(0, ${stripY + (phone ? 42 : 54) * zoom}px, 0)`;
      see(clock.current, 1 - gone);
    }

    // Lines: one at a time, each leaves upwards as the next arrives.
    const show = [1 - part(p, 0.09, 0.125), Math.min(part(p, 0.13, 0.17), 1 - part(p, 0.56, 0.6)), part(p, 0.66, 0.75)];
    lines.current.forEach((el, i) => {
      if (!el) return;
      const leaving = i === 0 ? p > 0.09 : i === 1 && p > 0.5;
      see(el, show[i]);
      el.style.transform = `translate3d(0, ${(1 - out(show[i])) * (leaving ? -40 : 48)}px, 0)`;
    });
    if (shade.current) see(shade.current, part(p, 0.6, 0.74));

    // Cards: cut from the playhead into a fan, then out to the wall with their reposts behind them.
    const fan = (i: number) => {
      const d = i - MIDDLE;
      return { x: d * cardW * (phone ? 0.38 : 0.94), y: d * d * cardW * 0.045 + h * (phone ? 0.015 : 0.035), r: d * (phone ? 5 : 3.5) };
    };
    const wall = phone ? WALLS.tall : WALLS.wide;
    const cellW = phone ? w / 3.35 : w / 6.3;
    const wallScale = (cellW * 0.92) / cardW;
    const cellH = cardH * wallScale + cellW * 0.08;
    const spare = Array.from({ length: wall.cols * wall.rows }, (_, c) => c).filter((c) => !wall.own.includes(c));

    cards.current.forEach((el, i) => {
      if (!el) return;
      const own = i < CUTS.length;
      const cell = own ? wall.own[i] : spare[i - CUTS.length];
      if (cell === undefined) {
        see(el, 0);
        return;
      }
      const c = cell % wall.cols;
      const r = Math.floor(cell / wall.cols);
      const dx = c - (wall.cols - 1) / 2;
      const dy = r - (wall.rows - 1) / 2;
      const far = Math.min(1, Math.hypot(dx / wall.cols, dy / wall.rows) * 1.5);
      const t = inOut(part(p, SPREAD + far * 0.05, SPREAD + 0.16 + far * 0.06));
      const drift = (c % 2 ? 1 : -1) * (cellH * 0.16 + (p - 0.8) * h * 0.16);
      const toX = dx * cellW;
      const toY = dy * cellH + drift;

      const parent = own ? i : Math.max(0, CUTS.indexOf(wallReel(cell, wall.cols)) === -1 ? MIDDLE : CUTS.indexOf(wallReel(cell, wall.cols)));
      const from = fan(parent);
      let { x, y, r: turn } = from;
      let scale = own ? 1 : 0.9;
      let opacity = own ? 1 : part(p, SPREAD, SPREAD + 0.03);
      if (own) {
        const pop = part(p, cutAt(i), cutAt(i) + POP);
        const lift = outBack(pop);
        const small = (phone ? 54 : 72) / cardH;
        x = mix(0, from.x, lift);
        y = mix(stripY, from.y, lift);
        turn = mix(0, from.r, lift);
        scale = mix(small, 1, lift);
        opacity = part(pop, 0, 0.18);
      }
      x = mix(x, toX, t);
      y = mix(y, toY, t);
      turn = mix(turn, 0, t);
      scale = mix(scale, wallScale, t);
      see(el, opacity);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    });
  }, []);

  // A wheel moves in steps, so the scene glides after it. A finger is already smooth: on phones the scene stays
  // right under it instead of trailing behind.
  const follow = useCallback(
    (p: number) => {
      at.current = p;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (lite) paint(p);
      else scrolled.set(p);
    },
    [lite, paint, scrolled],
  );
  useScrollProgress(section, 0, 1, follow);
  useMotionValueEvent(glide, "change", paint);

  useEffect(() => {
    const el = stage.current;
    const root = section.current;
    if (!el || !root) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const now = () => paint(still.matches ? 0.5 : at.current);
    runs.current = CUTS.map((_, i) => [...(strip.current?.querySelectorAll<HTMLElement>(`[data-cut="${i}"]`) ?? [])]);
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect;
      size.current = { w, h };
      const phone = w < 640;
      setTall(phone);
      el.style.setProperty("--card", `${cardWidth(w, h)}px`);
      now();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "300px" });
    io.observe(root);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [paint]);

  // Clips play while the scene is on screen: three on a computer, one on a phone.
  const plays = (i: number) => near && !saveData && (lite ? i === MIDDLE : i > 0 && i < 4);
  const wall = tall ? WALLS.tall : WALLS.wide;
  const spare = Array.from({ length: wall.cols * wall.rows }, (_, c) => c).filter((c) => !wall.own.includes(c));

  return (
    <section
      ref={section}
      aria-labelledby="cut-title"
      className="relative h-[400svh] border-t border-line [contain:none]! motion-reduce:h-[100svh] sm:h-[440svh]"
    >
      <div ref={stage} className="sticky top-0 h-[100svh] overflow-clip bg-ink" style={{ "--card": "15vw" } as CSSProperties}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_58%,rgba(255,90,31,0.13),transparent_70%)]" />

        {/* Cards get their own layers only while the scene is near: twenty-one of them is a lot of phone memory. */}
        <div aria-hidden className={`absolute inset-0 isolate ${near ? "[&>*]:will-change-transform" : ""}`}>
          {Array.from({ length: CARDS }, (_, i) => {
            const own = i < CUTS.length;
            const cell = own ? wall.own[i] : spare[i - CUTS.length];
            const reel = reels[own ? CUTS[i] : wallReel(cell ?? 0, wall.cols)];
            const src = reelSrc(reel, true);
            return (
              <div
                key={i}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className="absolute left-1/2 top-1/2 aspect-[9/16] w-[var(--card)] overflow-hidden rounded-[14px] bg-panel-2"
                style={{ marginLeft: "calc(var(--card) / -2)", marginTop: "calc(var(--card) * -0.889)", opacity: 0, zIndex: own ? 10 - Math.abs(i - MIDDLE) : 1 }}
              >
                <Image src={src.poster} alt="" fill sizes="(min-width: 640px) 220px, 130px" className="object-cover" />
                {own && plays(i) && (
                  <video
                    src={src.video}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    onPlaying={(e) => (e.currentTarget.style.visibility = "visible")}
                    className="invisible absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <span className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-ink/80 to-transparent" />
                <PlatformIcon name={own ? reelPlatform[reel.platform] : (["instagram", "tiktok", "shorts"] as const)[i % 3]} className="absolute bottom-[5%] left-[8%] h-[7%] w-auto text-bone" />
              </div>
            );
          })}
        </div>

        <div
          ref={shade}
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(75%_46%_at_50%_50%,rgba(8,8,8,0.93)_0%,rgba(8,8,8,0.82)_50%,rgba(8,8,8,0.3)_100%)] opacity-0"
        />

        {/* The long video, its playhead and running time */}
        <div aria-hidden className="absolute left-1/2 top-1/2 [--fh:54px] [--fw:96px] sm:[--fh:72px] sm:[--fw:128px]">
          <div
            ref={strip}
            className={`absolute flex origin-left ${near ? "will-change-transform" : ""}`}
            style={{ top: "calc(var(--fh) / -2)", transform: "translate3d(calc(var(--fw) * -6.4), 6svh, 0) scale(2.2)" }}
          >
            {FRAMES.map((f, i) => (
              <span
                key={i}
                data-cut={f.cut ?? undefined}
                className={`relative block h-[var(--fh)] w-[var(--fw)] shrink-0 border-r border-ink bg-[url(/reels/strip-1.webp)] bg-[length:400%_600%] transition-opacity duration-300 ${f.cut !== null || i < LEAD ? "" : "opacity-40"}`}
                style={{ backgroundPosition: `${(f.frame / 3) * 100}% ${(f.reel / 5) * 100}%` }}
              >
                {f.cut !== null && <span className="absolute inset-x-0 -top-[5px] h-[2px] bg-signal" />}
              </span>
            ))}
          </div>
          <div ref={head} className="absolute -left-px w-[2px] bg-signal" style={{ height: "calc(var(--fh) + 26px)", top: "calc((var(--fh) + 26px) / -2)" }}>
            <span className="absolute -left-[5px] -top-1 h-3 w-3 rotate-45 rounded-[3px] bg-signal" />
          </div>
          <span ref={clock} className="mono absolute -left-9 h-[18px] w-[72px] text-center text-[0.75rem] leading-[18px] text-signal [contain:strict]">
            00:10:05
          </span>
        </div>

        <h2 id="cut-title" className="pointer-events-none absolute inset-0 z-20 text-center">
          {[
            <>
              You bring <span className="text-signal">one long video.</span>
            </>,
            <>
              We cut <span className="text-signal">the best moments.</span>
            </>,
          ].map((line, i) => (
            <span
              key={i}
              ref={(el) => {
                lines.current[i] = el;
              }}
              className="display absolute inset-x-4 top-[13svh] mx-auto block text-balance text-[clamp(2.3rem,5.6vw,5rem)] leading-[0.95]"
              style={i ? { opacity: 0 } : undefined}
            >
              {line}
            </span>
          ))}
          <span
            ref={(el) => {
              lines.current[2] = el;
            }}
            className="absolute inset-x-4 top-1/2 block opacity-0"
          >
            <span className="block -translate-y-1/2">
              <span className="display block text-[clamp(2.6rem,8.4vw,8rem)]">
                Then it&apos;s <span className="text-signal">everywhere.</span>
              </span>
              <span className="mt-6 block text-[1.05rem] text-bone/85 sm:text-xl">
                {site.postsPublishedLabel} posts across {site.accountsLabel} accounts so far.
              </span>
            </span>
          </span>
        </h2>
      </div>
    </section>
  );
}
