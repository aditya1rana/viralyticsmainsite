"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { Timecode } from "@/components/visual/Timecode";
import { reelSrc, type Reel } from "@/content/reels";
import { useLite, useSaveData } from "@/lib/lite";

const platformName = { instagram: "Instagram Reels", youtube: "YouTube Shorts", tiktok: "TikTok" } as const;
const ease = [0.16, 1, 0.3, 1] as const;
/** How long each clip is shown before the deck moves on. */
const CLIP_MS = 4000;

function wrap(d: number, n: number) {
  // Shortest signed distance on a ring of n items.
  const m = ((d % n) + n) % n;
  return m > n / 2 ? m - n : m;
}

/**
 * One reel at a time: the active clip plays muted for a few seconds, neighbours peek
 * behind it, and the deck advances on its own. Clips can't be opened or paused.
 *
 * Performance: only the active card mounts a <video> (one decoder at a time); the others
 * are still poster images. Phones and slow devices get the 360p encode; Data Saver gets
 * posters only.
 */
export function ReelDeck({ reels, className = "" }: { reels: Reel[]; className?: string }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lite = useLite();
  const saveData = useSaveData();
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

  // Play the active clip while on screen; advance after CLIP_MS.
  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      v.muted = true;
      v.defaultMuted = true;
      if (inView) v.play().catch(() => {});
      else v.pause();
    }
    if (!inView || n < 2) return;
    const timer = window.setTimeout(next, CLIP_MS);
    return () => clearTimeout(timer);
  }, [index, inView, n, next]);

  const current = reels[index];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* Viewfinder bar */}
      <div className="mono mx-auto mb-4 flex w-[min(68vw,300px)] items-center justify-center gap-2 text-[0.72rem] text-mute">
        <span className="rec-dot" aria-hidden />
        <span className="text-bone">REC</span>
        <Timecode className="text-signal" />
      </div>

      {/* Stage */}
      <div className="relative mx-auto aspect-[9/16] w-[min(68vw,300px)]" aria-roledescription="carousel" aria-label="Clips from the Viralytics network">
        {reels.map((r, i) => {
          const d = wrap(i - index, n);
          // Cards further than one step away wait just behind the neighbours (keeps layout width bounded).
          const pos = Math.max(-1.2, Math.min(1.2, d));
          const active = d === 0;
          const visible = Math.abs(d) <= 1;
          const { video, poster } = reelSrc(r, lite);
          return (
            <motion.div
              key={r.id}
              aria-hidden={!active}
              initial={false}
              animate={{
                x: reduce ? `${pos * 100}%` : `${pos * 58}%`,
                rotate: reduce ? 0 : pos * 7,
                scale: active ? 1 : 0.84,
                opacity: visible ? 1 : 0,
              }}
              transition={{ duration: reduce ? 0 : 0.7, ease }}
              style={{ zIndex: 10 - Math.abs(d) }}
              className={`absolute inset-0 overflow-hidden rounded-[22px] border border-line-2 bg-panel ${
                lite ? "" : "shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]"
              }`}
              onClick={() => !active && visible && setIndex(i)}
            >
              {active && !saveData ? (
                <video
                  key={video}
                  ref={videoRef}
                  src={video}
                  poster={poster}
                  muted
                  playsInline
                  autoPlay={inView}
                  preload="auto"
                  disablePictureInPicture
                  disableRemotePlayback
                  tabIndex={-1}
                  className="pointer-events-none h-full w-full select-none object-cover"
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : visible || i === (index + 1) % n ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={poster} alt="" draggable={false} decoding="async" className="pointer-events-none h-full w-full select-none object-cover" />
              ) : null}
              {/* Cheap dimming for side cards (no CSS filter on video layers). */}
              <span
                aria-hidden
                className={`pointer-events-none absolute inset-0 bg-ink transition-opacity duration-700 ${active ? "opacity-0" : "opacity-60"}`}
              />
              {active && <span className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/50 to-transparent" />}
            </motion.div>
          );
        })}

      </div>

      <p className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-mute">
        Cross-posted by our clippers on
        <span className="inline-flex items-center gap-1.5 text-bone">
          <PlatformIcon name="instagram" className="h-3.5 w-3.5" /> Reels
        </span>
        <span className="inline-flex items-center gap-1.5 text-bone">
          <PlatformIcon name="tiktok" className="h-3.5 w-3.5" /> TikTok
        </span>
        <span className="inline-flex items-center gap-1.5 text-bone">
          <PlatformIcon name="shorts" className="h-3.5 w-3.5" /> Shorts
        </span>
      </p>
      <p className="sr-only" aria-live="polite">
        Showing clip {index + 1} of {n}, from {platformName[current.platform]}
      </p>
    </div>
  );
}
