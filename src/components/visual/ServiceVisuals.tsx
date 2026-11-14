import { Check } from "lucide-react";
import { ClipTile } from "./ClipTile";

/** Long-form timeline with highlighted moments being lifted out as vertical clips. */
export function CutVisual() {
  const segments = [
    { l: 8, w: 9 },
    { l: 31, w: 7 },
    { l: 52, w: 11 },
    { l: 78, w: 8 },
  ];
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-panel p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <span className="label text-mute">Source · long-form</span>
        <span className="label text-signal">01:12:44:00</span>
      </div>
      <div className="relative mt-4 aspect-video overflow-hidden rounded-xl border border-line bg-[linear-gradient(135deg,#1c1c1c,#0d0d0d)]">
        <div className="absolute inset-0 flex items-end justify-center gap-[1.2%] px-[6%] pb-[18%]" aria-hidden>
          {Array.from({ length: 48 }).map((_, i) => (
            <span
              key={i}
              className="wave-bar w-full rounded-full bg-bone/20"
              style={{ height: `${18 + ((i * 53) % 62)}%`, animationDelay: `${(i % 8) * 0.09}s` }}
            />
          ))}
        </div>
        <div className="absolute inset-x-[4%] bottom-[8%] h-2 rounded-full bg-bone/10">
          {segments.map((s, i) => (
            <span key={i} className="absolute top-0 h-full rounded-full bg-signal" style={{ left: `${s.l}%`, width: `${s.w}%` }} />
          ))}
          <span className="playhead absolute -top-1.5 h-5 w-0.5 bg-bone" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-4 gap-3">
        {segments.map((_, i) => (
          <div key={i} className="aspect-[9/16] text-[13px]">
            <ClipTile seed={i + 3} />
          </div>
        ))}
      </div>
      <p className="label mt-5 text-dim">Strong moments → platform-ready shorts</p>
    </div>
  );
}

/** One clip fanning out to many pages. */
export function FanVisual() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-panel p-6 sm:p-8">
      <span className="label text-mute">One approved clip · many pages</span>
      <div className="relative mx-auto mt-6 flex h-[340px] items-center justify-center">
        {Array.from({ length: 7 }).map((_, i) => {
          const off = i - 3;
          return (
            <div
              key={i}
              className="absolute aspect-[9/16] w-[23%] text-[12px] transition-transform"
              style={{
                transform: `translateX(${off * 46}%) rotate(${off * 7}deg) translateY(${Math.abs(off) * 6}%)`,
                zIndex: 10 - Math.abs(off),
                opacity: 1 - Math.abs(off) * 0.17,
              }}
            >
              <ClipTile seed={2} platform={(["instagram", "tiktok", "shorts"] as const)[(i + 3) % 3]} />
            </div>
          );
        })}
      </div>
      <p className="label mt-4 text-dim">Same edit · same message · on-brand everywhere</p>
    </div>
  );
}

/** Same source, different creative takes. */
export function VariantsVisual() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-panel p-6 sm:p-8">
      <span className="label text-mute">One source · many creative takes</span>
      <div className="mt-6 grid grid-cols-3 gap-x-3 gap-y-4">
        {[0, 1, 2, 3, 4, 5].map((s) => (
          <div key={s}>
            <div className="aspect-[9/16] text-[13px]">
              <ClipTile seed={s} />
            </div>
            <p className="label mt-2 text-center text-[0.6rem] text-dim">
              {["Hook A", "Hook B", "Subtitles", "Trend audio", "Fast cut", "Story"][s]}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** End-to-end pipeline checklist. */
export function PipelineVisual() {
  const steps = [
    "Source content collection",
    "Editing & clip creation",
    "Campaign guidelines",
    "Clipper distribution",
    "Publishing across platforms",
    "Performance monitoring",
    "Campaign reporting",
  ];
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-panel p-6 sm:p-8">
      <span className="label text-mute">Managed by Viralytics</span>
      <ol className="relative mt-6 space-y-2.5">
        <span aria-hidden className="absolute bottom-4 left-[15px] top-4 w-px bg-gradient-to-b from-signal to-signal/10" />
        {steps.map((s, i) => (
          <li key={s} className="relative flex items-center gap-4 rounded-xl border border-line bg-ink/70 px-3 py-3">
            <span className="relative z-10 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-signal text-ink">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-[0.95rem] text-bone">{s}</span>
            <span className="label ml-auto text-dim">0{i + 1}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
