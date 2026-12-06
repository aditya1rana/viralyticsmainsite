"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { reelSrc, type Reel } from "@/content/reels";
import { useSaveData } from "@/lib/lite";

/** The example rate the counters use, per 1,000 approved views. */
const RATE = 1.5;
/** How long each clip's views take to climb, in ms. */
const CLIMB_MS = 5200;
/** Views each clip ends on: different per clip so the numbers don't repeat. */
const TARGETS = [48200, 131500, 22800, 87400, 310200, 64900, 19700, 152300];

const icon = { instagram: "instagram", tiktok: "tiktok", youtube: "shorts" } as const;
const views = (n: number) => n.toLocaleString("en-US");
const dollars = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * The landing page's one big moment: a phone plays real clips from the network while its view
 * count climbs, and the pay beside it climbs with it at an example rate. Bursts of views fly from
 * the phone into the pay. One small video at a time, and nothing runs off screen.
 */
export function ViewsToMoney({ reels }: { reels: Reel[] }) {
  const reduce = useReducedMotion();
  const saveData = useSaveData();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.3 });
  const [clip, setClip] = useState(0);
  const [count, setCount] = useState(reduce ? TARGETS[0] : 0);
  const [playing, setPlaying] = useState(false);
  const [bursts, setBursts] = useState<{ id: number; n: number }[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const reel = reels[clip % reels.length];
  const target = TARGETS[clip % TARGETS.length];

  // Views climb towards this clip's target, then the next clip comes on.
  useEffect(() => {
    if (reduce || !inView) return;
    let raf = 0;
    const start = performance.now();
    let lastBurst = 0;
    let lastPaint = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / CLIMB_MS);
      // About 20 updates a second is smooth for a counter and far cheaper than every frame.
      if (now - lastPaint > 50 || t === 1) {
        lastPaint = now;
        setCount(Math.round(easeOut(t) * target));
      }
      // A burst every ~900 ms while the count is still moving fast.
      if (now - lastBurst > 900 && t < 0.85) {
        lastBurst = now;
        const n = Math.max(100, Math.round((target * (easeOut(Math.min(1, t + 0.17)) - easeOut(t))) / 100) * 100);
        setBursts((b) => [...b.slice(-3), { id: now, n }]);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const next = window.setTimeout(() => {
      setCount(0);
      setPlaying(false);
      setClip((c) => c + 1);
    }, CLIMB_MS + 1600);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(next);
    };
  }, [clip, inView, reduce, target]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView, clip]);

  const { video: src, poster } = reelSrc(reel, true);
  const earned = (count / 1000) * RATE;

  return (
    <div ref={root} className="relative mx-auto w-full max-w-[460px] select-none" aria-label="Example: a clip's views and what they pay" role="img">
      {/* Glow behind the phone */}
      <div aria-hidden className="absolute left-[18%] top-[10%] h-[70%] w-[64%] rounded-full bg-signal/20 blur-[90px]" />

      <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:gap-6">
        {/* Phone */}
        <div className="relative aspect-[9/19] w-full max-w-[250px] justify-self-end rounded-[38px] border border-line-2 bg-ink p-[7px] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)]">
          <div className="relative h-full w-full overflow-hidden rounded-[31px] bg-panel">
            <AnimatePresence initial={false}>
              <motion.div
                key={reel.id}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={poster} alt="" draggable={false} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                {!saveData && (
                  <video
                    // The outgoing clip unmounts after the new one mounts; keep pointing at the new one.
                    ref={(el) => {
                      if (el) video.current = el;
                    }}
                    src={src}
                    muted
                    playsInline
                    loop
                    preload="auto"
                    disablePictureInPicture
                    disableRemotePlayback
                    tabIndex={-1}
                    onPlaying={() => setPlaying(true)}
                    // Hidden until it plays: Chrome paints a transparent <video> as a black box.
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${playing ? "visible opacity-100" : "invisible opacity-0"}`}
                  />
                )}
              </motion.div>
            </AnimatePresence>
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink/90 via-ink/40 to-transparent" />
            <div aria-hidden className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-3.5 text-[0.7rem] text-bone/80">
              <span className="h-[18px] w-[64px] rounded-full bg-ink" />
              <PlatformIcon name={icon[reel.platform]} className="h-4 w-4" />
            </div>
            {/* Live views on the clip */}
            <div className="absolute inset-x-3.5 bottom-4">
              <p className="text-[0.72rem] text-bone/70">Views on this clip</p>
              <p className="display mt-0.5 text-[1.7rem] leading-none tabular-nums text-bone">{views(count)}</p>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-bone/15">
                <div className="h-full rounded-full bg-signal transition-[width] duration-100" style={{ width: `${(count / target) * 100}%` }} />
              </div>
            </div>
          </div>

          {/* Bursts of views leaving the phone */}
          <div aria-hidden className="pointer-events-none absolute right-[-6px] top-[38%]">
            <AnimatePresence>
              {bursts.map((b) => (
                <motion.span
                  key={b.id}
                  className="absolute right-0 whitespace-nowrap rounded-full bg-signal px-2.5 py-1 text-[0.75rem] font-semibold tabular-nums text-ink"
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.7 }}
                  animate={{ opacity: [0, 1, 1, 0], x: [0, 40, 90, 120], y: [0, -26, -10, 14], scale: [0.7, 1, 1, 0.8] }}
                  transition={{ duration: 1.3, ease: "easeOut", times: [0, 0.25, 0.75, 1] }}
                  onAnimationComplete={() => setBursts((all) => all.filter((x) => x.id !== b.id))}
                >
                  +{views(b.n)}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Pay */}
        <div className="w-[min(46vw,190px)] space-y-3">
          <div className="rounded-[22px] border border-line-2 bg-panel/90 p-4">
            <p className="text-[0.78rem] text-mute">You earn</p>
            <p className="display mt-1 text-[clamp(1.7rem,4.4vw,2.35rem)] leading-none tabular-nums text-signal">{dollars(earned)}</p>
            <p className="mt-2 text-[0.75rem] leading-snug text-dim">{dollars(RATE)} per 1,000 approved views</p>
          </div>
          {/* Phones skip this one: the clip strip right below shows the same covers. */}
          <div className="hidden rounded-[22px] border border-line bg-panel/70 p-4 sm:block">
            <p className="text-[0.78rem] text-mute">Clips posted by the network</p>
            <div className="mt-2 flex -space-x-2">
              {reels.slice(0, 5).map((r) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={r.id} src={reelSrc(r).poster} alt="" loading="lazy" className="h-9 w-7 rounded-md border-2 border-panel object-cover" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-5 text-center text-[0.78rem] text-dim">Example numbers. Every campaign sets its own rate and budget.</p>
    </div>
  );
}
