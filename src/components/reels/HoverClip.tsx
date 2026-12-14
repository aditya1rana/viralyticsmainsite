"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PlatformIcon, platformNames, type Platform } from "@/components/brand/PlatformIcon";
import { reelPlatform } from "@/components/reels/ClipPoster";
import { reelSrc, type Reel } from "@/content/reels";
import { useLite, useSaveData } from "@/lib/lite";

/**
 * One real clip as a tile: its poster until someone points at it (or taps it on a phone), then it plays
 * in place, muted and looping. Only the clip being watched loads its video. With `autoPlay` it plays by
 * itself while on screen instead (one per view, for a visual's main clip).
 * `active`/`onActiveChange` let a group keep a single clip playing at a time.
 */
export function HoverClip({
  reel,
  platform = "own",
  label = "name",
  sizes = "200px",
  className = "",
  frameClassName = "aspect-[9/16]",
  autoPlay = false,
  active,
  onActiveChange,
}: {
  reel: Reel;
  /** The platform shown in the corner: the clip's own, another (a repost elsewhere), or none. */
  platform?: Platform | "own" | "none";
  /** Show the platform's name beside its icon, or the icon only. */
  label?: "name" | "icon";
  sizes?: string;
  className?: string;
  frameClassName?: string;
  autoPlay?: boolean;
  active?: boolean;
  onActiveChange?: (on: boolean) => void;
}) {
  const [own, setOwn] = useState(false);
  const [inView, setInView] = useState(false);
  const pointer = useRef("");
  const root = useRef<HTMLButtonElement>(null);
  const lite = useLite();
  const saveData = useSaveData();
  const controlled = active !== undefined;
  const on = autoPlay ? inView : controlled ? active : own;
  const set = (v: boolean) => (controlled ? onActiveChange?.(v) : setOwn(v));
  const shown = platform === "own" ? reelPlatform[reel.platform] : platform === "none" ? null : platform;
  const src = reelSrc(reel, lite);

  useEffect(() => {
    if (!autoPlay || !root.current) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.4 });
    io.observe(root.current);
    return () => io.disconnect();
  }, [autoPlay]);

  return (
    <button
      ref={root}
      type="button"
      aria-label={`${on ? "Stop" : "Play"} clip${shown ? `, posted on ${platformNames[shown]}` : ""}`}
      aria-pressed={autoPlay ? undefined : on}
      onPointerDown={(e) => (pointer.current = e.pointerType)}
      onPointerEnter={(e) => {
        pointer.current = e.pointerType;
        if (!autoPlay && e.pointerType === "mouse") set(true);
      }}
      onPointerLeave={(e) => {
        if (!autoPlay && e.pointerType === "mouse") set(false);
      }}
      onClick={(e) => {
        if (autoPlay) return;
        // A mouse already plays on hover; taps and the keyboard toggle.
        if (e.detail !== 0 && pointer.current === "mouse") return;
        set(!on);
      }}
      className={`group relative block w-full overflow-hidden rounded-xl bg-panel-2 outline-offset-4 transition-transform duration-500 ease-[var(--ease-out-expo)] active:scale-[0.98] ${frameClassName} ${className}`}
    >
      <Image
        src={src.poster}
        alt=""
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
      />
      {on && !saveData && (
        <video
          src={src.video}
          poster={src.poster}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          onPlaying={(e) => (e.currentTarget.style.opacity = "1")}
          className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300"
        />
      )}
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/80 to-transparent" />
      {shown && (
        <span aria-hidden className="absolute bottom-[7%] left-[8%] flex items-center gap-2 text-[0.78rem] font-medium text-bone">
          <PlatformIcon name={shown} className="h-4 w-4 shrink-0" />
          {label === "name" && <span className="hidden truncate sm:inline">{platformNames[shown]}</span>}
        </span>
      )}
      {!autoPlay && (
        <span
          aria-hidden
          className={`absolute right-[7%] top-[5%] grid h-8 w-8 place-items-center rounded-full bg-ink/70 text-bone backdrop-blur transition-all duration-300 group-hover:scale-110 group-hover:bg-signal group-hover:text-ink ${
            on ? "opacity-0" : "opacity-100"
          }`}
        >
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
        </span>
      )}
    </button>
  );
}
