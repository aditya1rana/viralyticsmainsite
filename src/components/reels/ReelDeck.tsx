"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { Timecode } from "@/components/visual/Timecode";
import { reelSrc, type Reel } from "@/content/reels";

const platformIcon = { instagram: "instagram", youtube: "shorts", tiktok: "tiktok" } as const;
const platformName = { instagram: "Instagram Reels", youtube: "YouTube Shorts", tiktok: "TikTok" } as const;
const ease = [0.16, 1, 0.3, 1] as const;
/** Longest a single clip stays on screen before the deck moves on. */
const MAX_MS = 14000;

function wrap(d: number, n: number) {
  // Shortest signed distance on a ring of n items.
  const m = ((d % n) + n) % n;
  return m > n / 2 ? m - n : m;
}

/**
 * One reel at a time: the active clip plays muted, neighbours peek behind it,
 * story-style progress segments advance automatically. Clips can't be opened or paused.
 */
export function ReelDeck({ reels, className = "" }: { reels: Reel[]; className?: string }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const bar = useRef<HTMLSpanElement>(null);
  const n = reels.length;

  const next = useCallback(() => setIndex((i) => (i + 1) % n), [n]);

  // Visibility: only play while the deck is on screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Play the active clip, pause the rest, advance on end or after MAX_MS.
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      v.muted = true;
      v.defaultMuted = true;
      if (i !== index) {
        v.pause();
        return;
      }
      if (!inView) {
        v.pause();
        return;
      }
      v.preload = "auto";
      v.currentTime = 0;
      v.play().catch(() => {});
    });
    if (!inView || n < 2) return;
    const v = videos.current[index];
    const onEnd = () => next();
    v?.addEventListener("ended", onEnd);
    const timer = window.setTimeout(next, MAX_MS);
    let raf = 0;
    const started = performance.now();
    const tick = () => {
      const byVideo = v && v.duration ? v.currentTime / Math.min(v.duration, MAX_MS / 1000) : 0;
      const byTime = (performance.now() - started) / MAX_MS;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, Math.max(byVideo, byTime))})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      v?.removeEventListener("ended", onEnd);
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [index, inView, n, next]);

  const current = reels[index];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* Viewfinder bar */}
      <div className="mono mx-auto mb-4 flex w-[min(68vw,300px)] items-center justify-between text-[0.72rem] text-mute">
        <span className="flex items-center gap-2">
          <span className="rec-dot" aria-hidden />
          <span className="text-bone">REC</span>
          <Timecode className="text-signal" />
        </span>
        <span className="tabular-nums">
          {String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </span>
      </div>

      {/* Stage */}
      <div className="relative mx-auto aspect-[9/16] w-[min(68vw,300px)]" aria-roledescription="carousel" aria-label="Clips from the Viralytics network">
        {reels.map((r, i) => {
          const d = wrap(i - index, n);
          // Cards further than one step away wait just behind the neighbours (keeps layout width bounded).
          const pos = Math.max(-1.2, Math.min(1.2, d));
          const active = d === 0;
          const visible = Math.abs(d) <= 1;
          const { video, poster } = reelSrc(r);
          return (
            <motion.div
              key={r.id}
              aria-hidden={!active}
              initial={false}
              animate={{
                x: reduce ? `${pos * 100}%` : `${pos * 58}%`,
                rotate: reduce ? 0 : pos * 7,
                scale: active ? 1 : 0.84,
                opacity: visible ? (active ? 1 : 0.55) : 0,
                filter: active ? "brightness(1)" : "brightness(0.55)",
              }}
              transition={{ duration: reduce ? 0 : 0.8, ease }}
              style={{ zIndex: 10 - Math.abs(d) }}
              className="absolute inset-0 overflow-hidden rounded-[22px] border border-line-2 bg-panel shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]"
              onClick={() => !active && visible && setIndex(i)}
            >
              <video
                ref={(el) => {
                  videos.current[i] = el;
                }}
                src={video}
                poster={poster}
                muted
                playsInline
                preload={visible ? "metadata" : "none"}
                disablePictureInPicture
                disableRemotePlayback
                tabIndex={-1}
                className="pointer-events-none h-full w-full select-none object-cover"
                onContextMenu={(e) => e.preventDefault()}
              />
              {/* platform badge */}
              <span className="pointer-events-none absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-ink/45 text-white backdrop-blur-md">
                <PlatformIcon name={platformIcon[r.platform]} className="h-4 w-4" title={platformName[r.platform]} />
              </span>
              {active && <span className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/50 to-transparent" />}
            </motion.div>
          );
        })}

        {/* Story progress, over the active card */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 mr-11 flex gap-1" aria-hidden>
          {reels.map((r, i) => (
            <span key={r.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
              {i < index && <span className="block h-full w-full bg-white" />}
              {i === index && <span ref={bar} className="block h-full w-full origin-left bg-white" style={{ transform: "scaleX(0)" }} />}
            </span>
          ))}
        </div>
      </div>

      {/* Selector */}
      <div className="mt-6 flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Choose a clip">
        {reels.map((r, i) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Clip ${i + 1} of ${n}, ${platformName[r.platform]}`}
            onClick={() => setIndex(i)}
            className={`grid h-9 w-9 place-items-center rounded-lg border transition-all duration-300 ${
              i === index ? "border-bone bg-bone text-ink" : "border-line-2 bg-ink/50 text-mute hover:border-bone/40 hover:text-bone"
            }`}
          >
            <PlatformIcon name={platformIcon[r.platform]} className="h-3.5 w-3.5" />
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Showing clip {index + 1} of {n}, from {platformName[current.platform]}
      </p>
    </div>
  );
}
