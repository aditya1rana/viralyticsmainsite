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
    <div className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-line bg-panel lg:grid-cols-12">
      <div className="space-y-8 p-6 sm:p-9 lg:col-span-7">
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
          <div className="mt-3 flex flex-wrap gap-2">
            {RATES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={rate === r}
                onClick={() => setRate(r)}
                className={`h-10 rounded-full px-4 text-[0.9375rem] tabular-nums transition-colors ${
                  rate === r ? "bg-bone text-ink" : "border border-line-2 text-mute hover:border-bone/40 hover:text-bone"
                }`}
              >
                ${r.toFixed(2)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="relative flex flex-col justify-between gap-8 border-t border-line bg-ink/40 p-6 sm:p-9 lg:col-span-5 lg:border-l lg:border-t-0">
        <div aria-hidden className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-signal/15 blur-[80px]" />
        <div className="relative" aria-live="polite">
          <p className="text-[0.9375rem] text-mute">A month at this pace</p>
          <Rolling value={perMonth} className="display mt-2 block text-[clamp(2.8rem,6vw,4.2rem)] leading-none text-signal" />
          <dl className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-line p-4">
              <dt className="text-[0.8125rem] text-mute">Per clip</dt>
              <dd className="mt-1 text-[1.25rem] text-bone">
                <Rolling value={perClip} />
              </dd>
            </div>
            <div className="rounded-2xl border border-line p-4">
              <dt className="text-[0.8125rem] text-mute">Per week</dt>
              <dd className="mt-1 text-[1.25rem] text-bone">
                <Rolling value={perWeek} />
              </dd>
            </div>
          </dl>
        </div>
        <p className="relative text-[0.8125rem] leading-relaxed text-dim">
          An example, not a promise. Only views on approved clips count, and a campaign stops paying when its budget runs out.
        </p>
      </div>
    </div>
  );
}
