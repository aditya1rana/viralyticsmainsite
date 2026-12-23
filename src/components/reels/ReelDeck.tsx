"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { Timecode } from "@/components/visual/Timecode";
import { reelSrc, type Reel } from "@/content/reels";
import { useLite, useSaveData, useSlowConnection } from "@/lib/lite";

const platformName = { instagram: "Instagram Reels", youtube: "YouTube Shorts", tiktok: "TikTok" } as const;
/** How long each clip plays before the deck moves on. */
const CLIP_MS = 4000;
/** A clip that can't start within this long (very slow network) is skipped; its poster shows meanwhile. */
const STALL_MS = 12000;

function wrap(d: number, n: number) {
  // Shortest signed distance on a ring of n items.
  const m = ((d % n) + n) % n;
  return m > n / 2 ? m - n : m;
}

/**
 * One reel at a time: the active clip plays muted for a few seconds, neighbours peek
 * behind it, and the deck advances on its own. Clips can't be opened or paused.
 *
 * Loading: every card shows its poster first, and a clip fades in over it only once it's actually
 * playing, so a card is never blank. The clock for each clip starts when it plays, not when it's
 * picked, and once the current clip has loaded the next one loads quietly behind it, so switching
 * is instant instead of starting a new download every few seconds. At most two <video> elements
 * exist (playing + next). Phones, slow devices and slow connections get the 360p encode; Data
 * Saver gets posters only. Nothing plays or ticks while the deck is off screen or the tab is hidden.
 */
export function ReelDeck({ reels, className = "" }: { reels: Reel[]; className?: string }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [onScreen, setOnScreen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  /** Id of the clip that is actually playing right now. */
  const [playingId, setPlayingId] = useState<string | null>(null);
  /** Whether the next clip may start loading: only after the first one has, so they don't compete. */
  const [warm, setWarm] = useState(false);
  /** Clips load only once the deck has been on screen; below the fold on a phone, posters are enough. */
  const [seen, setSeen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const videos = useRef(new Map<string, HTMLVideoElement>());
  const lite = useLite();
  const slow = useSlowConnection();
  const saveData = useSaveData();
  const n = reels.length;
  const inView = onScreen && pageVisible;
  const current = reels[index];
  const nextId = reels[(index + 1) % n].id;

  const next = useCallback(() => setIndex((i) => (i + 1) % n), [n]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setOnScreen(e.isIntersecting);
        if (e.isIntersecting) setSeen(true);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    const onVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Play the active clip from the start while in view; every other clip stays paused.
  useEffect(() => {
    for (const [id, v] of videos.current) {
      if (id === current.id && inView) v.play().catch(() => {});
      else v.pause();
    }
  }, [current.id, inView]);

  // Move on CLIP_MS after the active clip starts playing (or straight away without video).
  const playing = playingId === current.id;
  useEffect(() => {
    if (!inView || n < 2) return;
    const timer = window.setTimeout(next, saveData ? CLIP_MS : playing ? CLIP_MS : STALL_MS);
    return () => clearTimeout(timer);
  }, [index, inView, playing, saveData, n, next]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* Viewfinder bar */}
      <div className="mono mx-auto mb-4 flex w-[min(68vw,300px)] items-center justify-center gap-2 text-[0.72rem] text-mute">
        <span className="rec-dot" aria-hidden />
        <span className="text-bone">REC</span>
        <Timecode className="text-signal" running={inView} />
      </div>

      {/* Stage */}
      <div className="relative mx-auto aspect-[9/16] w-[min(68vw,300px)]" aria-roledescription="carousel" aria-label="Clips from the Viralytics network">
        {reels.map((r, i) => {
          const d = wrap(i - index, n);
          // Cards further than one step away wait just behind the neighbours (keeps layout width bounded).
          const pos = Math.max(-1.2, Math.min(1.2, d));
          const active = d === 0;
          const isNext = r.id === nextId;
          const visible = Math.abs(d) <= 1;
          const { video, poster } = reelSrc(r, lite || slow);
          const withVideo = seen && !saveData && (active || (isNext && warm));
          return (
            <div
              key={r.id}
              aria-hidden={!active}
              // A CSS transition, so the browser moves the cards by itself, even while the page scrolls.
              style={{
                transform: `translateX(${pos * (reduce ? 100 : 58)}%) rotate(${reduce ? 0 : pos * 7}deg) scale(${active ? 1 : 0.84})`,
                opacity: visible ? 1 : 0,
                zIndex: 10 - Math.abs(d),
              }}
              className={`absolute inset-0 transition-[transform,opacity] duration-700 ease-[var(--ease-out-expo)] motion-reduce:transition-none overflow-hidden rounded-[22px] border border-line-2 bg-panel ${
                lite ? "" : "shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]"
              }`}
              onClick={() => !active && visible && setIndex(i)}
            >
              {(visible || isNext) && (
                // The poster is always underneath, so the card shows a frame while its clip loads.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={poster}
                  alt=""
                  draggable={false}
                  decoding="async"
                  fetchPriority={active && index === 0 ? "high" : "auto"}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
                />
              )}
              {withVideo && (
                <video
                  key={video}
                  ref={(el) => {
                    if (el) videos.current.set(r.id, el);
                    else videos.current.delete(r.id);
                  }}
                  src={video}
                  muted
                  playsInline
                  loop
                  preload="auto"
                  disablePictureInPicture
                  disableRemotePlayback
                  tabIndex={-1}
                  onPlaying={() => setPlayingId(r.id)}
                  onCanPlayThrough={() => active && setWarm(true)}
                  onError={() => active && next()}
                  // Hidden, not just transparent: Chrome paints a transparent <video> as a black box
                  // over the poster, which left loading and preloaded cards dark.
                  className={`pointer-events-none absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-300 ${
                    active && playingId === r.id ? "visible opacity-100" : "invisible opacity-0"
                  }`}
                  onContextMenu={(e) => e.preventDefault()}
                />
              )}
              {/* Cheap dimming for side cards (no CSS filter on video layers). */}
              <span
                aria-hidden
                className={`pointer-events-none absolute inset-0 bg-ink transition-opacity duration-700 ${active ? "opacity-0" : "opacity-60"}`}
              />
              {active && <span className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/50 to-transparent" />}
            </div>
          );
        })}
      </div>

      <p className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-mute">
        <span>
          <span className="sm:hidden">Posted on</span>
          <span className="max-sm:hidden">Cross-posted by our clippers on</span>
        </span>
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
