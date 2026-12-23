"use client";

import { motion, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useState } from "react";

const RATES = [0.5, 1, 1.5, 2, 3];
// The views slider moves on a log scale: small numbers get room, big ones are still reachable.
const MIN_VIEWS = 1000;
const MAX_VIEWS = 1_000_000;
const toViews = (p: number) => Math.round(MIN_VIEWS * Math.pow(MAX_VIEWS / MIN_VIEWS, p / 100) / 100) * 100;
const toPos = (v: number) => (Math.log(v / MIN_VIEWS) / Math.log(MAX_VIEWS / MIN_VIEWS)) * 100;

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: n < 1000 ? 2 : 0, maximumFractionDigits: n < 1000 ? 2 : 0 })}`;

/** A number that glides to its new value instead of jumping. */
function Rolling({ value, className = "" }: { value: number; className?: string }) {
  const spring = useSpring(value, { stiffness: 140, damping: 22 });
  const text = useTransform(spring, (v) => usd(Math.max(0, v)));
  useEffect(() => {
    spring.set(value);
  }, [spring, value]);
  return <motion.span className={`tabular-nums ${className}`}>{text}</motion.span>;
}

/** Work out your pay: views per clip, clips a week and the campaign rate, with live totals. */
export function PayCalculator() {
  const id = useId();
  const [pos, setPos] = useState(toPos(25000));
  const [clips, setClips] = useState(5);
  const [rate, setRate] = useState(1.5);
  const views = toViews(pos);
  const perClip = (views / 1000) * rate;
  const perWeek = perClip * clips;
  const perMonth = perWeek * 4.33;

  return (
    <div className="grid grid-cols-1 border-t border-line-2 lg:grid-cols-12">
      <div className="space-y-9 pb-10 pt-8 lg:col-span-6 lg:py-12 lg:pr-14">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor={`${id}-views`} className="text-[0.9375rem] text-mute">
              Approved views per clip
            </label>
            <span className="display text-[1.5rem] tabular-nums text-bone">{views.toLocaleString("en-US")}</span>
          </div>
          <input
            id={`${id}-views`}
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
            className="vx-range mt-4 w-full"
            style={{ "--fill": `${pos}%` } as React.CSSProperties}
          />
          <div className="mt-2 flex justify-between text-[0.75rem] text-dim">
            <span>1K</span>
            <span>1M</span>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor={`${id}-clips`} className="text-[0.9375rem] text-mute">
              Clips you post a week
            </label>
            <span className="display text-[1.5rem] tabular-nums text-bone">{clips}</span>
          </div>
          <input
            id={`${id}-clips`}
            type="range"
            min={1}
            max={30}
            value={clips}
            onChange={(e) => setClips(Number(e.target.value))}
            className="vx-range mt-4 w-full"
            style={{ "--fill": `${((clips - 1) / 29) * 100}%` } as React.CSSProperties}
          />
        </div>

        <fieldset>
          <legend className="text-[0.9375rem] text-mute">Campaign rate per 1,000 views</legend>
          <div className="mt-3 grid grid-cols-5 gap-1.5 sm:flex sm:gap-2">
            {RATES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={rate === r}
                onClick={() => setRate(r)}
                className={`h-11 rounded-full text-[0.9375rem] sm:px-4 tabular-nums transition-[background-color,color,scale] duration-300 active:scale-95 ${
                  rate === r ? "bg-bone text-ink" : "bg-bone/[0.07] text-mute hover:bg-bone/15 hover:text-bone"
                }`}
              >
                ${r.toFixed(2)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col justify-center border-t border-line-2 py-9 lg:col-span-6 lg:border-l lg:border-t-0 lg:py-12 lg:pl-14" aria-live="polite">
        <p className="text-lg text-mute">A month at this pace</p>
        <Rolling value={perMonth} className="display mt-3 block text-[clamp(3.6rem,17vw,7.4rem)] leading-[0.85] text-signal lg:text-[clamp(4.4rem,8.4vw,7.4rem)]" />
        <dl className="mt-9 flex gap-10">
          <div>
            <dt className="text-mute">Per clip</dt>
            <dd className="display mt-1.5 text-[1.7rem] text-bone">
              <Rolling value={perClip} />
            </dd>
          </div>
          <div className="border-l border-line-2 pl-10">
            <dt className="text-mute">Per week</dt>
            <dd className="display mt-1.5 text-[1.7rem] text-bone">
              <Rolling value={perWeek} />
            </dd>
          </div>
        </dl>
        <p className="mt-8 max-w-sm text-[0.9rem] text-mute">An example, not a promise. Only views on approved clips count, and a campaign stops paying when its budget runs out.</p>
      </div>
    </div>
  );
}
