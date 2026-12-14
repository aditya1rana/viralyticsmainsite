import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import type { Platform } from "@/components/brand/PlatformIcon";
import { HoverClip } from "@/components/reels/HoverClip";
import { PortfolioGrid } from "@/components/reels/PortfolioGrid";
import { PipelineSteps } from "./PipelineSteps";
import { reels } from "@/content/reels";

/*
 * The visuals beside each service and campaign model. All of them show the network's real clips (they play on
 * hover or tap) and sit straight on the page: no frame around them.
 */

/** Long-form timeline with highlighted moments, and the real short clips cut from it underneath. */
export function CutVisual() {
  const segments = [
    { l: 8, w: 9 },
    { l: 31, w: 7 },
    { l: 52, w: 11 },
    { l: 78, w: 8 },
  ];
  return (
    <div className="relative">
      <div className="relative overflow-hidden rounded-2xl bg-panel px-5 pb-5 pt-4">
        <div className="flex items-center justify-between">
          <span className="label text-mute">Source · long-form</span>
          <span className="label tabular-nums text-signal">01:12:44:00</span>
        </div>
        <div className="mt-5 flex h-16 items-end gap-[3px]" aria-hidden>
          {Array.from({ length: 64 }).map((_, i) => (
            <span
              key={i}
              className="wave-bar flex-1 rounded-full bg-bone/25"
              style={{ height: `${18 + ((i * 53) % 78)}%`, animationDelay: `${(i % 8) * 0.09}s` }}
            />
          ))}
        </div>
        <div className="relative mt-4 h-2 rounded-full bg-bone/10" aria-hidden>
          {segments.map((s, i) => (
            <span
              key={i}
              className="seg-pulse absolute top-0 h-full rounded-full"
              style={{ left: `${s.l}%`, width: `${s.w}%`, animationDelay: `${i * 1.5}s` }}
            />
          ))}
          <span className="playhead absolute -top-1.5 h-5 w-0.5 bg-bone" />
        </div>
      </div>
      <PortfolioGrid
        reels={reels.slice(1, 5)}
        columns="grid-cols-4"
        label="icon"
        sizes="(min-width: 1024px) 130px, 25vw"
        className="mt-4 !gap-3"
      />
    </div>
  );
}

/** One approved clip, published as-is across many pages: the same real clip, fanned out by platform. */
export function FanVisual() {
  const reel = reels[0];
  const copies: { p: Platform | "own"; d: number }[] = [
    { p: "tiktok", d: 2 },
    { p: "shorts", d: 1 },
    { p: "own", d: 0 },
    { p: "tiktok", d: 1 },
    { p: "instagram", d: 2 },
  ];
  return (
    <div className="relative mx-auto flex max-w-[600px] items-center justify-center pb-2 pt-10">
      {copies.map((c, i) => (
        <div
          key={i}
          style={{ "--s": 1 - c.d * 0.13, zIndex: 10 - c.d } as CSSProperties}
          className={`relative w-[31%] shrink-0 scale-[var(--s)] transition-[scale] duration-500 ease-[var(--ease-out-expo)] hover:!z-30 hover:[--s:1.04] ${
            i ? "-ml-[11%]" : ""
          } ${c.d ? "opacity-90 hover:opacity-100" : ""}`}
        >
          {c.d === 0 && (
            <span className="absolute -top-9 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-signal px-3 py-1.5 text-[0.8rem] font-semibold text-ink">
              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
              Approved
            </span>
          )}
          <HoverClip
            reel={reel}
            platform={c.p}
            label="icon"
            autoPlay={c.d === 0}
            sizes="(min-width: 1024px) 190px, 30vw"
            className="shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
          />
        </div>
      ))}
    </div>
  );
}

/** Same source, different creative takes: six different real edits from the network. */
export function VariantsVisual() {
  return <PortfolioGrid reels={reels.slice(0, 6)} columns="grid-cols-3" label="icon" sizes="(min-width: 1024px) 170px, 30vw" />;
}

/** End-to-end: everything Viralytics runs, as an open checklist timeline. */
export function PipelineVisual() {
  return (
    <PipelineSteps
      title="Managed by Viralytics"
      steps={[
        "Source content collection",
        "Editing & clip creation",
        "Campaign guidelines",
        "Clipper distribution",
        "Publishing across platforms",
        "Performance monitoring",
        "Campaign reporting",
      ]}
    />
  );
}
