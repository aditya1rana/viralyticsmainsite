"use client";

import { useRef, useState } from "react";
import type { DayPoint } from "@/lib/server/analytics";
import { compact, count, plural, whole } from "@/lib/format";

/** What a chart counts, singular and plural: ["clip", "clips"]. */
export type Unit = readonly [one: string, many: string];

/** Rounds a max up to a clean axis top (1, 2, 5 x 10^n) so ticks read as round numbers. */
function niceTop(max: number) {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= max / 4)! * pow;
  return Math.ceil(max / step) * step;
}

const tick = (n: number) => (n >= 10_000 ? compact(n) : whole(n));

/**
 * One day picked out of a series by moving a mouse or a finger along the plot, or with the arrow keys. A
 * finger's choice stays after it lifts; a mouse's goes when it leaves.
 */
function useDay(n: number) {
  const [day, setDay] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const at = (e: React.PointerEvent) => {
    const r = plot.current!.getBoundingClientRect();
    setDay(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n))));
  };
  const props = {
    ref: plot,
    tabIndex: 0,
    onPointerDown: at,
    onPointerMove: at,
    onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && setDay(null),
    onBlur: () => setDay(null),
    onKeyDown: (e: React.KeyboardEvent) => {
      const to = { ArrowRight: (day ?? -1) + 1, ArrowLeft: (day ?? n) - 1, Home: 0, End: n - 1 }[e.key];
      if (e.key === "Escape") setDay(null);
      if (to === undefined) return;
      e.preventDefault();
      setDay(Math.min(n - 1, Math.max(0, to)));
    },
  };
  return { day, props };
}

/** The figure above a plot: the whole period, or the day being pointed at. */
function Readout({ value, unit, note, live }: { value: string; unit: string; note: string; live: boolean }) {
  return (
    <p className="mb-5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5" aria-live="polite">
      <span className="display text-[2rem] leading-none tabular-nums text-bone">{value}</span>
      <span className="text-[0.9375rem] text-mute">{unit}</span>
      <span className={`text-[0.9375rem] transition-colors ${live ? "text-signal" : "text-dim"}`}>{note}</span>
    </p>
  );
}

function Axis({ ticks, height }: { ticks: number[]; height: number }) {
  return (
    <div className="relative w-10 shrink-0 text-right" style={{ height }} aria-hidden>
      {ticks.map((t, i) => (
        <span key={i} className="absolute right-0 -translate-y-1/2 text-[0.8125rem] tabular-nums text-dim" style={{ top: `${(i / 2) * 100}%` }}>
          {tick(t)}
        </span>
      ))}
    </div>
  );
}

const Grid = () => (
  <>
    {[0, 50, 100].map((t) => (
      <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${t}%` }} />
    ))}
  </>
);

/** First, middle and last day. */
function Days({ data }: { data: DayPoint[] }) {
  return (
    <div className="ml-[3.25rem] mt-2.5 flex justify-between text-[0.8125rem] text-dim" aria-hidden>
      <span>{data[0]?.label}</span>
      <span>{data[Math.floor(data.length / 2)]?.label}</span>
      <span>{data.at(-1)?.label}</span>
    </div>
  );
}

function AsTable({ data, many }: { data: DayPoint[]; many: string }) {
  return (
    <div className="sr-only">
        <table>
      <caption>{many} per day</caption>
      <tbody>
        {data.map((d) => (
          <tr key={d.day}>
            <th scope="row">{d.label}</th>
            <td>{d.n}</td>
          </tr>
        ))}
      </tbody>
    </table>
      </div>
  );
}

const PLOT = "relative min-w-0 flex-1 cursor-crosshair touch-pan-y select-none rounded-[2px] outline-offset-8";

/** Columns, one per day. Move along them to read any day. */
export function DailyColumns({ data, unit: [one, many], height = 190 }: { data: DayPoint[]; unit: Unit; height?: number }) {
  const { day, props } = useDay(data.length);
  const top = niceTop(Math.max(...data.map((d) => d.n), 0));
  const total = data.reduce((n, d) => n + d.n, 0);
  const peak = data.reduce((best, d) => (d.n > best.n ? d : best), data[0]);
  const at = day === null ? null : data[day];
  return (
    <figure data-dm>
      <Readout
        live={Boolean(at)}
        value={at ? whole(at.n) : whole(total)}
        unit={at ? plural(at.n, one, many) : plural(total, one, many)}
        note={at ? at.label : total ? `in ${data.length} days. Busiest day was ${peak.label} with ${whole(peak.n)}.` : `in the last ${data.length} days`}
      />
      <div className="flex gap-3">
        <Axis ticks={[top, top / 2, 0]} height={height} />
        <div {...props} role="group" aria-label={`${many} per day. Use the arrow keys to read each day.`} className={PLOT} style={{ height }}>
          <Grid />
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => (
              <span key={d.day} className="flex h-full min-w-0 flex-1 items-end justify-center">
                <span
                  className={`dm-y block w-full max-w-[24px] rounded-t-[4px] transition-colors duration-150 ${day === null ? "bg-signal/85" : day === i ? "bg-ember" : "bg-signal/30"}`}
                  style={{ height: d.n ? `max(3px, ${(d.n / top) * 100}%)` : 0, "--i": i } as React.CSSProperties}
                />
              </span>
            ))}
          </div>
          {day !== null && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-bone/25" style={{ left: `${((day + 0.5) / data.length) * 100}%` }} />}
        </div>
      </div>
      <Days data={data} />
      <AsTable data={data} many={many} />
    </figure>
  );
}

function niceStep(range: number) {
  if (range <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(range));
  return [1, 2, 2.5, 5, 10].find((s) => s * pow >= range)! * pow;
}

/**
 * A level over time (member count). The axis fits the data's range rather than starting at zero, so
 * day-to-day change is visible; the ticks say where it starts.
 */
export function LevelLine({ data, unit: [one, many], height = 200, color = "#ff5a1f" }: { data: DayPoint[]; unit: Unit; height?: number; color?: string }) {
  const { day, props } = useDay(data.length);
  const values = data.map((d) => d.n);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = niceStep((max - min) / 3 || Math.max(1, max * 0.02));
  const lo = Math.max(0, Math.floor(min / step) * step - (min === max ? step : 0));
  const hi = Math.max(lo + step, Math.ceil(max / step) * step);
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  // Each point sits in the middle of its day, the same place the pointer reads it.
  const x = (i: number) => ((i + 0.5) / data.length) * 100;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(d.n).toFixed(2)}`).join(" ");
  const last = data.at(-1)!;
  const first = data[0];
  const shown = day ?? data.length - 1;
  return (
    <figure data-dm>
      <Readout
        live={day !== null}
        value={whole(data[shown].n)}
        unit={plural(data[shown].n, one, many)}
        note={day === null ? `now, ${last.n >= first.n ? "up" : "down"} ${whole(Math.abs(last.n - first.n))} since ${first.label}` : data[day].label}
      />
      <div className="flex gap-3">
        <Axis ticks={[hi, (hi + lo) / 2, lo]} height={height} />
        <div {...props} role="group" aria-label={`${many} per day. Use the arrow keys to read each day.`} className={PLOT} style={{ height }}>
          <Grid />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="dm-wipe absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <path d={`${line} L${x(data.length - 1)},100 L${x(0)},100 Z`} fill={color} fillOpacity={0.1} />
            <path d={line} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          {day !== null && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-bone/25" style={{ left: `${x(day)}%` }} />}
          <span aria-hidden className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-ink" style={{ left: `${x(shown)}%`, bottom: `${100 - y(data[shown].n)}%`, background: color }} />
        </div>
      </div>
      <Days data={data} />
      <AsTable data={data} many={many} />
      <p className="sr-only">{count(last.n, one, many)} now.</p>
    </figure>
  );
}
