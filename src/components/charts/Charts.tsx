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
