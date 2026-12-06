import Link from "next/link";
import type { DayPoint } from "@/lib/server/analytics";
import { compact, whole } from "@/lib/format";

/** Rounds a max up to a clean axis top (1, 2, 5 x 10^n) so ticks read as round numbers. */
function niceTop(max: number) {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= max / 4)! * pow;
  return Math.ceil(max / step) * step;
}

const tick = (n: number) => (n >= 10_000 ? compact(n) : whole(n));

/**
 * Columns, one per day. Single series, so the title names it and there's no legend.
 * Each column has a hover/focus tooltip and the whole series is also in a screen-reader table.
 */
export function DailyColumns({ data, unit, height = 180 }: { data: DayPoint[]; unit: string; height?: number }) {
  const max = Math.max(...data.map((d) => d.n), 0);
  const top = niceTop(max);
  const ticks = [top, top / 2, 0];
  const total = data.reduce((n, d) => n + d.n, 0);
  const peak = data.reduce((best, d) => (d.n > best.n ? d : best), data[0]);
  return (
    <figure>
      <div className="flex gap-3">
        <div className="relative w-9 shrink-0 text-right" style={{ height }} aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className="label absolute right-0 -translate-y-1/2 tabular-nums text-dim" style={{ top: `${(i / 2) * 100}%` }}>
              {tick(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }}>
          {ticks.map((t, i) => (
            <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${(i / 2) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d) => (
              <div key={d.day} tabIndex={0} className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none" aria-label={`${d.label}: ${whole(d.n)} ${unit}`}>
                <span
                  className="block w-full max-w-[24px] rounded-t-[4px] bg-signal/85 transition-colors group-hover:bg-signal group-focus-visible:bg-signal"
                  style={{ height: d.n ? `max(3px, ${(d.n / top) * 100}%)` : 0 }}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-line-2 bg-panel-3 px-2.5 py-1.5 text-[0.8rem] text-bone shadow-lg group-hover:block group-focus-visible:block">
                  <span className="block text-mute">{d.label}</span>
                  <span className="tabular-nums">
                    {whole(d.n)} {unit}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="label ml-12 mt-2 flex justify-between text-dim" aria-hidden>
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data.at(-1)?.label}</span>
      </div>
      <figcaption className="mt-3 text-[0.875rem] text-mute">
        {total ? (
          <>
            {whole(total)} {unit} in {data.length} days. Busiest day was {peak.label} with {whole(peak.n)}.
          </>
        ) : (
          <>No {unit} in the last {data.length} days.</>
        )}
      </figcaption>
      <table className="sr-only">
        <caption>
          {unit} per day
        </caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <th scope="row">{d.label}</th>
              <td>{d.n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export type BarRow = { key: string; label: React.ReactNode; value: number; detail?: string; href?: string };

/** Horizontal bars, sorted by the caller. Value sits at the bar's tip in text ink. */
export function Bars({ rows, format = compact, empty = "Nothing yet." }: { rows: BarRow[]; format?: (n: number) => string; empty?: string }) {
  if (!rows.length) return <p className="py-8 text-center text-mute">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-[0.9rem]">
              <span className="min-w-0 truncate text-bone">{r.label}</span>
              <span className="shrink-0 tabular-nums text-bone">
                {format(r.value)}
                {r.detail && <span className="ml-2 text-mute">{r.detail}</span>}
              </span>
            </span>
            <span className="mt-1.5 block h-2.5 overflow-hidden rounded-r-[4px] bg-panel-3">
              <span className="block h-full rounded-r-[4px] bg-signal/85 transition-colors group-hover:bg-signal" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }} />
            </span>
          </>
        );
        return (
          <li key={r.key}>
            {r.href ? (
              <Link href={r.href} className="group block rounded-lg outline-offset-4">
                {body}
              </Link>
            ) : (
              <div className="group">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ── Shared ──────────────────────────────────────────────────────────────────────────────────────────

/** Status colours for charts, validated on the dashboard panel (#151514): good, waiting, bad. */
export const STATUS_COLORS = { good: "#2fa866", waiting: "#c98f1f", bad: "#c8456f" } as const;
/** Two opposite poles (joins and leaves), validated on the same panel. */
export const FLOW_COLORS = { in: "#ff5a1f", out: "#4f8fe0" } as const;

export type Series = { key: string; label: string; color: string };

/** Colour key and name, in text ink. The swatch carries identity; the text never takes the colour. */
export function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.85rem]">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2 text-mute">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: i.color }} />
          {i.label}
          {i.value && <span className="tabular-nums text-bone">{i.value}</span>}
        </li>
      ))}
    </ul>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-line-2 bg-panel-3 px-2.5 py-1.5 text-[0.8rem] text-bone shadow-lg group-hover:block group-focus-visible:block">
      {children}
    </span>
  );
}

function XLabels({ labels, inset = "ml-12" }: { labels: string[]; inset?: string }) {
  return (
    <div className={`label ${inset} mt-2 flex justify-between text-dim`} aria-hidden>
      <span>{labels[0]}</span>
      <span>{labels[Math.floor(labels.length / 2)]}</span>
      <span>{labels.at(-1)}</span>
    </div>
  );
}

// ── Stacked columns ────────────────────────────────────────────────────────────────────────────────

/** One column per day, split into series. 2px panel-coloured gaps separate the parts; legend above. */
export function StackedColumns<K extends string>({
  data,
  series,
  unit,
  height = 200,
}: {
  data: ({ day: string; label: string } & Record<K, number>)[];
  series: (Series & { key: K })[];
  unit: string;
  height?: number;
}) {
  const totals = data.map((d) => series.reduce((n, s) => n + d[s.key], 0));
  const top = niceTop(Math.max(...totals, 0));
  const ticks = [top, top / 2, 0];
  const sums = series.map((s) => data.reduce((n, d) => n + d[s.key], 0));
  return (
    <figure>
      <div className="mb-4">
        <Legend items={series.map((s, i) => ({ label: s.label, color: s.color, value: whole(sums[i]) }))} />
      </div>
      <div className="flex gap-3">
        <div className="relative w-9 shrink-0 text-right" style={{ height }} aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className="label absolute right-0 -translate-y-1/2 tabular-nums text-dim" style={{ top: `${(i / 2) * 100}%` }}>
              {tick(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }}>
          {ticks.map((t, i) => (
            <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${(i / 2) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, di) => {
              const parts = series.filter((s) => d[s.key] > 0);
              return (
                <div
                  key={d.day}
                  tabIndex={0}
                  className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
                  aria-label={`${d.label}: ${series.map((s) => `${whole(d[s.key])} ${s.label.toLowerCase()}`).join(", ")}`}
                >
                  <span className="flex w-full max-w-[24px] flex-col-reverse overflow-hidden rounded-t-[4px] opacity-90 transition-opacity group-hover:opacity-100" style={{ height: `${(totals[di] / top) * 100}%` }}>
                    {parts.map((s, pi) => (
                      <span
                        key={s.key}
                        className="block w-full shrink-0"
                        style={{ height: `${(d[s.key] / totals[di]) * 100}%`, background: s.color, borderTop: pi < parts.length - 1 ? "2px solid var(--panel)" : undefined }}
                      />
                    ))}
                  </span>
                  <Tip>
                    <span className="block text-mute">{d.label}</span>
                    {series.map((s) => (
                      <span key={s.key} className="flex items-center gap-2 tabular-nums">
                        <span aria-hidden className="h-2 w-2 rounded-[2px]" style={{ background: s.color }} />
                        {whole(d[s.key])} {s.label.toLowerCase()}
                      </span>
                    ))}
                  </Tip>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <XLabels labels={data.map((d) => d.label)} />
      <table className="sr-only">
        <caption>{unit} per day</caption>
        <thead>
          <tr>
            <th>Day</th>
            {series.map((s) => (
              <th key={s.key}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <th scope="row">{d.label}</th>
              {series.map((s) => (
                <td key={s.key}>{d[s.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ── Diverging columns ──────────────────────────────────────────────────────────────────────────────

/** Ins above the baseline, outs below it, on one scale: joins and leaves read as one picture. */
export function DivergingColumns({
  up,
  down,
  upLabel,
  downLabel,
  height = 200,
}: {
  up: DayPoint[];
  down: DayPoint[];
  upLabel: string;
  downLabel: string;
  height?: number;
}) {
  const maxUp = Math.max(...up.map((d) => d.n), 0);
  const maxDown = Math.max(...down.map((d) => d.n), 0);
  // A side with nothing on it keeps a sliver of the height rather than half of it.
  const topUp = maxUp || !maxDown ? niceTop(maxUp) : niceTop(maxDown) / 4;
  const topDown = maxDown ? niceTop(maxDown) : topUp / 4;
  const span = topUp + topDown;
  const zero = (topUp / span) * 100;
  const sumUp = up.reduce((n, d) => n + d.n, 0);
  const sumDown = down.reduce((n, d) => n + d.n, 0);
  return (
    <figure>
      <div className="mb-4">
        <Legend
          items={[
            { label: upLabel, color: FLOW_COLORS.in, value: whole(sumUp) },
            { label: downLabel, color: FLOW_COLORS.out, value: whole(sumDown) },
          ]}
        />
      </div>
      <div className="flex gap-3">
        <div className="relative w-9 shrink-0 text-right" style={{ height }} aria-hidden>
          {[
            [topUp, 0],
            [0, zero],
            [topDown, 100],
          ].map(([t, at], i) => (
            <span key={i} className="label absolute right-0 -translate-y-1/2 tabular-nums text-dim" style={{ top: `${at}%` }}>
              {tick(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }}>
          {[0, zero, 100].map((at, i) => (
            <span key={i} aria-hidden className={`absolute inset-x-0 h-px ${i === 1 ? "bg-line-2" : "bg-line"}`} style={{ top: `${at}%` }} />
          ))}
          <div className="absolute inset-0 flex gap-[2px]">
            {up.map((d, i) => (
              <div key={d.day} tabIndex={0} className="group relative h-full min-w-0 flex-1 outline-none" aria-label={`${d.label}: ${d.n} ${upLabel.toLowerCase()}, ${down[i].n} ${downLabel.toLowerCase()}`}>
                <span className="absolute inset-x-0 flex justify-center" style={{ top: 0, height: `${zero}%` }}>
                  <span className="mt-auto block w-full max-w-[24px] rounded-t-[4px] opacity-90 group-hover:opacity-100" style={{ height: d.n ? `max(3px, ${(d.n / topUp) * 100}%)` : 0, background: FLOW_COLORS.in }} />
                </span>
                <span className="absolute inset-x-0 bottom-0 flex justify-center" style={{ height: `${100 - zero}%` }}>
                  <span className="block w-full max-w-[24px] rounded-b-[4px] opacity-90 group-hover:opacity-100" style={{ height: down[i].n ? `max(3px, ${(down[i].n / topDown) * 100}%)` : 0, background: FLOW_COLORS.out }} />
                </span>
                <Tip>
                  <span className="block text-mute">{d.label}</span>
                  <span className="block tabular-nums">
                    {whole(d.n)} {upLabel.toLowerCase()}
                  </span>
                  <span className="block tabular-nums">
                    {whole(down[i].n)} {downLabel.toLowerCase()}
                  </span>
                </Tip>
              </div>
            ))}
          </div>
        </div>
      </div>
      <XLabels labels={up.map((d) => d.label)} />
      <figcaption className="mt-3 text-[0.875rem] text-mute">
        Net {sumUp - sumDown >= 0 ? "gain" : "loss"} of {whole(Math.abs(sumUp - sumDown))} in {up.length} days.
      </figcaption>
      <table className="sr-only">
        <caption>
          {upLabel} and {downLabel} per day
        </caption>
        <tbody>
          {up.map((d, i) => (
            <tr key={d.day}>
              <th scope="row">{d.label}</th>
              <td>{d.n}</td>
              <td>{down[i].n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ── Line (a level over time) ───────────────────────────────────────────────────────────────────────

function niceStep(range: number) {
  if (range <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(range));
  return [1, 2, 2.5, 5, 10].find((s) => s * pow >= range)! * pow;
}

/**
 * A level over time (member count). The axis fits the data's range rather than starting at zero, so
 * day-to-day change is visible; the ticks say where it starts. Hover any day for its value.
 */
export function LevelLine({ data, unit, height = 200, color = FLOW_COLORS.in }: { data: DayPoint[]; unit: string; height?: number; color?: string }) {
  const values = data.map((d) => d.n);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = niceStep((max - min) / 3 || Math.max(1, max * 0.02));
  const lo = Math.max(0, Math.floor(min / step) * step - (min === max ? step : 0));
  const hi = Math.max(lo + step, Math.ceil(max / step) * step);
  const ticks = [hi, (hi + lo) / 2, lo];
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const x = (i: number) => (data.length === 1 ? 50 : (i / (data.length - 1)) * 100);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(d.n).toFixed(2)}`).join(" ");
  const last = data.at(-1)!;
  const first = data[0];
  return (
    <figure>
      <div className="flex gap-3">
        <div className="relative w-12 shrink-0 text-right" style={{ height }} aria-hidden>
          {ticks.map((t, i) => (
            <span key={i} className="label absolute right-0 -translate-y-1/2 tabular-nums text-dim" style={{ top: `${(i / 2) * 100}%` }}>
              {tick(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }}>
          {ticks.map((_, i) => (
            <span key={i} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${(i / 2) * 100}%` }} />
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <path d={`${line} L100,100 L0,100 Z`} fill={color} fillOpacity={0.1} />
            <path d={line} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          <span aria-hidden className="absolute h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-[var(--panel)]" style={{ left: "100%", bottom: `${100 - y(last.n)}%`, background: color }} />
          <div className="absolute inset-0 flex">
            {data.map((d) => (
              <div key={d.day} tabIndex={0} className="group relative h-full min-w-0 flex-1 outline-none" aria-label={`${d.label}: ${whole(d.n)} ${unit}`}>
                <span aria-hidden className="absolute inset-y-0 left-1/2 hidden w-px bg-line-2 group-hover:block group-focus-visible:block" />
                <span aria-hidden className="absolute left-1/2 hidden h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-[var(--panel)] group-hover:block group-focus-visible:block" style={{ bottom: `${100 - y(d.n)}%`, background: color }} />
                <Tip>
                  <span className="block text-mute">{d.label}</span>
                  <span className="tabular-nums">
                    {whole(d.n)} {unit}
                  </span>
                </Tip>
              </div>
            ))}
          </div>
        </div>
      </div>
      <XLabels labels={data.map((d) => d.label)} inset="ml-[3.75rem]" />
      <figcaption className="mt-3 text-[0.875rem] text-mute">
        {whole(last.n)} {unit} now, {last.n - first.n >= 0 ? "up" : "down"} {whole(Math.abs(last.n - first.n))} since {first.label}.
      </figcaption>
      <table className="sr-only">
        <caption>{unit} per day</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <th scope="row">{d.label}</th>
              <td>{d.n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ── Segmented bar (one whole, split into parts) ────────────────────────────────────────────────────

/** Near-black or white for text inside a fill, by the fill's luminance. */
function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#111110" : "#ffffff";
}

/** A tall bar split into parts, each block printing its share when it fits. The legend names the parts. */
export function SegmentBar({ parts, format = whole, label }: { parts: { label: string; value: number; color: string }[]; format?: (n: number) => string; label: string }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  if (!total) return <p className="py-3 text-[0.9rem] text-mute">Nothing yet.</p>;
  const shown = parts.filter((p) => p.value > 0);
  return (
    <figure>
      <div className="flex h-7 gap-[2px]" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${format(p.value)} (${Math.round((p.value / total) * 100)}%)`).join(", ")}`}>
        {shown.map((p) => {
          const share = p.value / total;
          return (
            <span key={p.label} tabIndex={0} className="group relative flex h-full items-center rounded-[4px] px-2 outline-none" style={{ width: `${share * 100}%`, background: p.color }}>
              {share >= 0.1 && (
                <span className="text-[0.8rem] font-medium tabular-nums" style={{ color: inkOn(p.color) }}>
                  {Math.round(share * 100)}%
                </span>
              )}
              <Tip>
                {p.label}: {format(p.value)} ({Math.round(share * 100)}%)
              </Tip>
            </span>
          );
        })}
      </div>
      <figcaption className="mt-3">
        <Legend items={parts.map((p) => ({ label: p.label, color: p.color, value: format(p.value) }))} />
      </figcaption>
    </figure>
  );
}

// ── Stat tile with a trend ─────────────────────────────────────────────────────────────────────────

/** A 30-day sparkline in the quiet ink, the latest point in the accent. */
function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const r = max - min || 1;
  const xy = points.map((v, i) => [(i / (points.length - 1)) * 100, 100 - ((v - min) / r) * 100] as const);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const [lx, ly] = xy.at(-1)!;
  return (
    <span className="relative mt-4 block h-8" aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={d} fill="none" stroke="var(--dim)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal ring-2 ring-[var(--panel)]" style={{ left: `${lx}%`, top: `${ly}%` }} />
    </span>
  );
}

/**
 * Label, value, change vs the previous period and a sparkline. `upIsGood` decides whether a rise is
 * shown as good news (members) or bad (clips waiting).
 */
export function TrendStat({
  label,
  value,
  delta,
  period = "vs the 7 days before",
  upIsGood = true,
  trend,
  hint,
  href,
  format = whole,
}: {
  label: string;
  value: string;
  delta?: number;
  /** How the change is written; compact for big counts like views. */
  format?: (n: number) => string;
  period?: string;
  upIsGood?: boolean;
  trend?: number[];
  hint?: string;
  href?: string;
}) {
  const good = delta == null || delta === 0 ? null : delta > 0 === upIsGood;
  const body = (
    <>
      <p className="label truncate text-mute">{label}</p>
      <p className="display mt-3 whitespace-nowrap text-[clamp(1.25rem,13cqi,2.2rem)] leading-none text-bone" title={value}>
        {value}
      </p>
      {delta != null ? (
        <p className="label mt-2 truncate text-dim">
          <span className={good == null ? "text-mute" : good ? "text-go" : "text-[#ff9a80]"}>
            {delta > 0 ? "▲" : delta < 0 ? "▼" : "•"} {format(Math.abs(delta))}
          </span>{" "}
          {period}
        </p>
      ) : (
        hint && <p className="label mt-2 truncate text-dim">{hint}</p>
      )}
      {trend && <Sparkline points={trend} />}
    </>
  );
  const cls = "@container block min-w-0 rounded-[18px] border border-line bg-panel p-5";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-line-2`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
