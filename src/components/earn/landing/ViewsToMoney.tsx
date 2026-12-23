"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { reelSrc, type Reel } from "@/content/reels";
import { useSaveData } from "@/lib/lite";
import { setText } from "@/lib/setText";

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
 * count climbs, and the pay beside it climbs with it at an example rate. New views float up the phone
 * like reactions on a live, clear of the numbers. One small video at a time, and nothing runs off screen.
 */
export function ViewsToMoney({ reels }: { reels: Reel[] }) {
  const reduce = useReducedMotion();
  const saveData = useSaveData();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.3 });
  const [clip, setClip] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [bursts, setBursts] = useState<{ id: number; n: number }[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const viewsText = useRef<HTMLParagraphElement>(null);
  const payText = useRef<HTMLParagraphElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const reel = reels[clip % reels.length];
  const target = TARGETS[clip % TARGETS.length];

  // The numbers are written straight to the page, so counting doesn't re-run the whole component.
  const show = useCallback(
    (count: number) => {
      setText(viewsText.current, views(count));
      setText(payText.current, dollars((count / 1000) * RATE));
      if (bar.current) bar.current.style.transform = `translateX(${((count / target - 1) * 100).toFixed(1)}%)`;
    },
    [target],
  );

  // Views climb towards this clip's target, then the next clip comes on.
  useEffect(() => {
    if (reduce) show(target);
    if (reduce || !inView) return;
    // About 20 updates a second is smooth for a counter and far cheaper than every frame; phones get 12.
    const every = document.documentElement.classList.contains("lite") ? 83 : 50;
    const start = performance.now();
    let lastBurst = 0;
    const tick = () => {
      const now = performance.now();
      const t = Math.min(1, (now - start) / CLIMB_MS);
      show(Math.round(easeOut(t) * target));
      // A burst every ~900 ms while the count is still moving fast.
      if (now - lastBurst > 900 && t < 0.85) {
        lastBurst = now;
        const n = Math.max(100, Math.round((target * (easeOut(Math.min(1, t + 0.17)) - easeOut(t))) / 100) * 100);
        setBursts((b) => [...b.slice(-3), { id: now, n }]);
      }
      if (t === 1) clearInterval(climb);
    };
    const climb = window.setInterval(tick, every);
    const next = window.setTimeout(() => {
      show(0);
      setPlaying(false);
      setClip((c) => c + 1);
    }, CLIMB_MS + 1600);
    return () => {
      clearInterval(climb);
      clearTimeout(next);
    };
  }, [clip, inView, reduce, target, show]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView, clip]);

  const { video: src, poster } = reelSrc(reel, true);

  return (
    <div ref={root} className="relative mx-auto w-full max-w-[540px] select-none" aria-label="Example: a clip's views and what they pay" role="img">
      {/* Glow behind the phone */}
      <div aria-hidden className="glow absolute left-[18%] top-[10%] h-[70%] w-[64%]" style={{ "--glow": "rgb(255 90 31 / 0.2)", "--soft": "90px", "--glow-lite": "rgb(255 90 31 / 0.15)" } as CSSProperties} />

      <div className="relative grid grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] items-center gap-5 sm:gap-8">
        {/* Phone */}
        <div className="relative aspect-[9/19] w-full max-w-[250px] justify-self-end rounded-[38px] border border-line-2 bg-ink p-[7px] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)] [.lite_&]:shadow-none">
          <div className="relative h-full w-full overflow-hidden rounded-[31px] bg-panel">
            <AnimatePresence initial={false}>
              <motion.div
                key={reel.id}
                className="absolute inset-0"
                initial={{ opacity: 0, transform: "scale(1.04)" }}
                animate={{ opacity: 1, transform: "scale(1)" }}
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
              <p ref={viewsText} className="display mt-0.5 text-[1.7rem] leading-none tabular-nums text-bone [contain:content]">
                0
              </p>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-bone/15">
                <div ref={bar} className="h-full rounded-full bg-signal" style={{ transform: "translateX(-100%)" }} />
              </div>
            </div>
          </div>

          {/* New views, floating up the side of the clip */}
          <div aria-hidden className="pointer-events-none absolute bottom-[27%] right-4">
            {bursts.map((b, i) => (
              <span
                key={b.id}
                className="burst absolute bottom-0 right-0 whitespace-nowrap rounded-full bg-signal px-2.5 py-1 text-[0.75rem] font-semibold tabular-nums text-ink"
                style={{ "--b1": i % 2 ? "-14px" : "-4px", "--b2": i % 2 ? "2px" : "-12px" } as CSSProperties}
                onAnimationEnd={() => setBursts((all) => all.filter((x) => x.id !== b.id))}
              >
                +{views(b.n)}
              </span>
            ))}
          </div>
        </div>

        {/* Pay */}
        <div className="relative">
          <p className="text-mute">You earn</p>
          <p ref={payText} className="display mt-2 text-[clamp(2.1rem,9.4vw,2.9rem)] leading-none tabular-nums text-signal [contain:content] sm:text-[3.6rem]">
            $0.00
          </p>
          <p className="mt-3 text-[0.9rem] leading-snug text-mute">{dollars(RATE)} per 1,000 approved views</p>
          <div className="mt-7 border-t border-line pt-4">
            <p className="text-[0.875rem] text-mute">Clips posted by the network</p>
            <div className="mt-3 flex -space-x-2">
              {reels.slice(0, 5).map((r) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={r.id} src={reelSrc(r).poster} alt="" loading="lazy" className="h-12 w-[34px] rounded-md border-2 border-ink object-cover" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-6 text-center text-[0.8125rem] text-mute">Example numbers. Every campaign sets its own rate and budget.</p>
    </div>
  );
}
