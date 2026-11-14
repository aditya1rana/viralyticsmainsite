import { ClipTile } from "./ClipTile";

/** Looping: a long-form timeline whose best moments light up and rise out as vertical clips. */
export function ClippingLoop() {
  const segs = [
    { l: 10, w: 13 },
    { l: 42, w: 10 },
    { l: 70, w: 14 },
  ];
  return (
    <div className="relative flex h-full flex-col justify-between gap-5 p-6 sm:p-8">
      <div className="relative overflow-hidden rounded-xl border border-line-2 bg-[linear-gradient(135deg,#1c1c1c,#0b0b0b)] px-4 pb-4 pt-5">
        <div className="mono flex justify-between text-[0.68rem] text-dim">
          <span>LONG-FORM · EP. 112</span>
          <span className="text-signal">01:12:44</span>
        </div>
        <div className="mt-4 flex h-14 items-end gap-[3px]" aria-hidden>
          {Array.from({ length: 56 }).map((_, i) => (
            <span
              key={i}
              className="wave-bar flex-1 rounded-full bg-bone/40"
              style={{ height: `${20 + ((i * 53) % 78)}%`, animationDelay: `${(i % 9) * 0.08}s` }}
            />
          ))}
        </div>
        <div className="relative mt-3 h-1.5 rounded-full bg-bone/[0.08]" aria-hidden>
          {segs.map((s, i) => (
            <span
              key={i}
              className="seg-pulse absolute inset-y-0 rounded-full"
              style={{ left: `${s.l}%`, width: `${s.w}%`, animationDelay: `${i * 2}s` }}
            />
          ))}
          <span className="playhead absolute -top-1.5 h-4 w-0.5 bg-bone" />
        </div>
      </div>
      <div className="flex items-end justify-center gap-3 sm:gap-4">
        {segs.map((_, i) => (
          <div key={i} className="clip-rise aspect-[9/16] w-[22%] max-w-[92px] text-[10px]" style={{ animationDelay: `${0.4 + i * 2}s` }}>
            <ClipTile seed={[2, 4, 0][i]} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Looping: one clip at the centre, pulses running out to a ring of clipper pages. */
export function DistributionLoop() {
  const nodes = Array.from({ length: 14 }, (_, i) => {
    const a = (-70 + (140 * i) / 13) * (Math.PI / 180);
    const r = i % 2 ? 40 : 30;
    return { x: 22 + Math.cos(a) * r * 1.55, y: 50 + Math.sin(a) * r * 1.05, i };
  });
  return (
    <div className="relative h-full">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {nodes.map((n) => (
          <line
            key={n.i}
            x1="22"
            y1="50"
            x2={n.x}
            y2={n.y}
            stroke="rgba(255,90,31,0.55)"
            strokeWidth="0.35"
            vectorEffect="non-scaling-stroke"
            className="path-draw"
            style={{ animationDelay: `${n.i * 0.1}s` }}
          />
        ))}
      </svg>
      {nodes.map((n) => (
        <span
          key={n.i}
          aria-hidden
          className="node-ping absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line-2"
          style={{ left: `${n.x}%`, top: `${n.y}%`, animationDelay: `${n.i * 0.23}s` }}
        />
      ))}
      <div className="absolute left-[22%] top-1/2 aspect-[9/16] w-[17%] max-w-[78px] -translate-x-1/2 -translate-y-1/2 text-[9px]">
        <div className="absolute -inset-3 rounded-2xl bg-signal/25 blur-xl" aria-hidden />
        <ClipTile seed={2} className="relative" />
      </div>
      <span className="mono absolute bottom-4 left-6 text-[0.68rem] text-dim sm:left-8">ONE CLIP → MANY PAGES</span>
      <span className="mono absolute right-6 top-4 text-[0.68rem] text-dim sm:right-8">1,000+ CLIPPERS</span>
    </div>
  );
}
