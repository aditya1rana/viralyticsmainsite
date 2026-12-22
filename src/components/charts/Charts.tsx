import Link from "next/link";
import { compact, whole } from "@/lib/format";

export { DailyColumns, LevelLine, type Unit } from "./DayCharts";

export type BarRow = { key: string; label: React.ReactNode; value: number; detail?: string; href?: string };

/** Horizontal bars, sorted by the caller. Value sits at the bar's tip in text ink. */
export function Bars({ rows, format = compact, empty = "Nothing yet." }: { rows: BarRow[]; format?: (n: number) => string; empty?: string }) {
  if (!rows.length) return <p className="py-2 text-mute">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-1">
      {rows.map((r, i) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-[0.9375rem]">
              <span className="min-w-0 truncate text-bone transition-colors group-hover:text-signal">{r.label}</span>
              <span className="shrink-0 tabular-nums text-bone">
                {format(r.value)}
                {r.detail && <span className="ml-2 text-mute">{r.detail}</span>}
              </span>
            </span>
            <span className="mt-2 block h-1.5">
              <span className="dm-x block h-full rounded-r-[4px] bg-signal/85 transition-colors group-hover:bg-ember" style={{ width: `${Math.max(1, (r.value / max) * 100)}%`, "--i": i } as React.CSSProperties} />
            </span>
          </>
        );
        return (
          <li key={r.key}>
            {r.href ? (
              <Link href={r.href} className="group block py-2.5">
                {body}
              </Link>
            ) : (
              <div className="group py-2.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ── Shared ──────────────────────────────────────────────────────────────────────────────────────────

/** Status colours for charts, validated on the dashboard ground (#0b0b0a), always beside their names: good, waiting, bad. */
export const STATUS_COLORS = { good: "#2fa866", waiting: "#c98f1f", bad: "#c8456f" } as const;
/** Colour key and name, in text ink. The swatch carries identity; the text never takes the colour. */
export function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.9rem]">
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
    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-bone px-2.5 py-1.5 text-[0.85rem] font-medium text-ink shadow-lg group-hover:block group-focus-visible:block">
      {children}
    </span>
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
  if (!total) return <p className="py-2 text-mute">Nothing yet.</p>;
  const shown = parts.filter((p) => p.value > 0);
  return (
    <figure>
      <div className="flex h-7 gap-[2px]" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${format(p.value)} (${Math.round((p.value / total) * 100)}%)`).join(", ")}`}>
        {shown.map((p, i) => {
          const share = p.value / total;
          return (
            <span key={p.label} tabIndex={0} className="dm-x group relative flex h-full min-w-[6px] items-center rounded-[4px] px-2" style={{ width: `${share * 100}%`, background: p.color, "--i": i * 3 } as React.CSSProperties}>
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
