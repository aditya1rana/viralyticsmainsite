import Link from "next/link";
import type { Dashboard } from "@/lib/server/clipper";
import { STATUS_COLORS } from "@/components/charts/Charts";
import { compact, money } from "@/lib/format";
import { Num } from "./Num";

/** The filled action on a page. */
export const primaryButton = "inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-signal px-6 text-[0.9688rem] font-medium text-ink transition-colors hover:bg-ember";
/** The quieter one beside it. */
export const ghostButton = "inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-line-2 px-6 text-[0.9688rem] text-bone transition-colors hover:border-bone/40";

export type SplitPart = { word: string; value: number; color: string; /** What the part covers, in a few words. */ note?: string };

/**
 * One amount split into its parts: a thin bar that draws in, then every part named with its value, so the
 * colours are never the only way to tell them apart.
 */
export function Split({ parts, format, big = false }: { parts: SplitPart[]; format: (n: number) => string; big?: boolean }) {
  const shown = parts.filter((p) => p.value > 0);
  return (
    <>
      <span className={`flex gap-[2px] ${big ? "h-2.5" : "h-1.5"} ${shown.length ? "" : "rounded-full bg-bone/[0.08]"}`} aria-hidden>
        {shown.map((p, i) => (
          <span key={p.word} className="dm-x min-w-[4px] rounded-[3px]" style={{ flexGrow: p.value, flexBasis: 0, background: p.color, "--i": i * 4 } as React.CSSProperties} />
        ))}
      </span>
      <span className={`flex flex-wrap gap-y-1.5 text-mute ${big ? "mt-4 gap-x-8 text-[0.9688rem]" : "mt-3 gap-x-4 text-[0.875rem]"}`}>
        {parts.map((p) => (
          <span key={p.word} className={`inline-flex gap-2 ${p.note ? "items-baseline" : "items-center"}`}>
            <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: p.color }} aria-hidden />
            <span>
              <span className="tabular-nums text-bone">{format(p.value)}</span> {p.word}
              {p.note && <span className="block text-[0.875rem] text-dim">{p.note}</span>}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

/** Lifetime earnings as the biggest thing on the page, and where that money is now. */
export function Earned({ d, label, hint, notes, children }: { d: Pick<Dashboard, "estimated" | "unpaid" | "owed" | "paid">; label: string; hint?: string; notes?: { unpaid?: string; owed?: string; paid?: string }; children?: React.ReactNode }) {
  const m = (n: number) => money(n, "USD", { cents: true });
  const value = m(d.estimated);
  return (
    <section aria-label="Total earnings">
      <div className="@container">
        <p className="dm-rise text-[1.0313rem] text-mute">{label}</p>
        {/* Sized by its own length, so it fills the width whether it reads $9.40 or $12,904.18. */}
        <p className="display mt-3 text-bone" style={{ fontSize: `clamp(3rem, ${Math.round(158 / Math.max(6, value.length))}cqi, 8.5rem)`, lineHeight: 0.95 }}>
          <Num value={value} />
        </p>
        {hint && <p className="mt-4 text-[0.9688rem] text-mute">{hint}</p>}
      </div>
      <div className="mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <div className="min-w-0 flex-1 basis-[20rem]">
          <Split
            big
            format={m}
            parts={[
              { word: "not paid yet", value: d.unpaid, color: "#d9d3c8", note: notes?.unpaid },
              { word: "on the way", value: d.owed, color: STATUS_COLORS.waiting, note: notes?.owed },
              { word: "paid out", value: d.paid, color: STATUS_COLORS.good, note: notes?.paid },
            ]}
          />
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}

const PARTS = [
  { key: "approved", word: "approved", color: STATUS_COLORS.good },
  { key: "pending", word: "in review", color: STATUS_COLORS.waiting },
  { key: "rejected", word: "rejected", color: STATUS_COLORS.bad },
] as const;

/** A big number with how much of it is approved, in review and rejected. */
export function SplitStat({ label, total, parts, format = compact, href }: { label: string; total: number; parts: Record<(typeof PARTS)[number]["key"], number>; format?: (n: number) => string; href?: string }) {
  const body = (
    <>
      <span className="block text-[0.9375rem] text-mute">{label}</span>
      <span className="display mb-5 mt-2.5 block text-[2.75rem] text-bone" style={{ lineHeight: 1 }}>
        <Num value={format(total)} />
      </span>
      <Split format={format} parts={PARTS.map((p) => ({ word: p.word, color: p.color, value: parts[p.key] }))} />
    </>
  );
  return href ? (
    <Link href={href} className="drule block pt-4">
      {body}
    </Link>
  ) : (
    <div className="drule pt-4">{body}</div>
  );
}
