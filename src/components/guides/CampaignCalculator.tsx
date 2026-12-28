"use client";

import { useId, useState } from "react";

const RATES = [1, 2, 3, 4, 5];
// The slider moves on a log scale, so 100K and 20M are both easy to reach.
const MIN = 100_000;
const MAX = 20_000_000;
const toViews = (p: number) => {
  const raw = MIN * Math.pow(MAX / MIN, p / 100);
  const step = raw < 1_000_000 ? 10_000 : 100_000;
  return Math.round(raw / step) * step;
};
const toPos = (v: number) => (Math.log(v / MIN) / Math.log(MAX / MIN)) * 100;

/** Average views per clip in two published campaigns (see `OurNumbers` in content/guides.tsx). */
const LOW = 1_500_000 / 367;
const HIGH = 15_000_000 / 1563;

const n = (v: number) => v.toLocaleString("en-US");
/** Two meaningful digits: these are estimates, and "1,043 clips" would look like a promise. */
const rough = (v: number) => {
  const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1));
  return Math.round(v / p) * p;
};

/** Views wanted and a rate in, clipper budget and a realistic number of clips out. */
export function CampaignCalculator() {
  const id = useId();
  const [pos, setPos] = useState(toPos(1_000_000));
  const [rate, setRate] = useState(2);
  const views = toViews(pos);

  return (
    <div className="border-y border-line-2">
      <div className="space-y-8 py-8">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor={`${id}-views`}>Views you want to pay for</label>
            <output htmlFor={`${id}-views`} className="display text-[1.5rem] tabular-nums text-bone">
              {n(views)}
            </output>
          </div>
          <input
            id={`${id}-views`}
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={pos}
            aria-valuetext={`${n(views)} views`}
            onChange={(e) => setPos(Number(e.target.value))}
            className="vx-range mt-4 w-full"
            style={{ "--fill": `${pos}%` } as React.CSSProperties}
          />
          <div className="mt-2 flex justify-between text-[0.75rem] text-dim">
            <span>100K</span>
            <span>20M</span>
          </div>
        </div>
        <fieldset>
          <legend>Rate per 1,000 views</legend>
          <div className="mt-3 grid grid-cols-5 gap-1.5 sm:flex sm:gap-2">
            {RATES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={rate === r}
                onClick={() => setRate(r)}
                className={`h-11 rounded-full text-[0.9375rem] tabular-nums transition-[background-color,color,scale] duration-300 active:scale-95 sm:px-6 ${
                  rate === r ? "bg-bone text-ink" : "bg-bone/[0.07] text-mute hover:bg-bone/15 hover:text-bone"
                }`}
              >
                ${r}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="border-t border-line-2 py-8" aria-live="polite">
        <p>Paid to clippers</p>
        <p className="display !mt-3 text-[clamp(3rem,13vw,5.6rem)] leading-[0.85] tabular-nums text-signal">${n((views / 1000) * rate)}</p>
        <p className="!mt-6">
          About{" "}
          <strong className="tabular-nums">
            {n(rough(views / HIGH))} to {n(rough(views / LOW))} clips
          </strong>
          , at the 4,100 to 9,600 views per clip we averaged in two campaigns.
        </p>
        <p className="!mt-3 text-[0.9rem]">An estimate, not a quote or a promise of views. Agency or platform fees are extra.</p>
      </div>
    </div>
  );
}
