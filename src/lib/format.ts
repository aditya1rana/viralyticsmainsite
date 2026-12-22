// Number and money formatting shared by every page.

export function money(n: number, currency = "USD", opts: { cents?: boolean } = {}) {
  const cents = opts.cents ?? (n > 0 && n < 100 && !Number.isInteger(n));
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(n);
}

export function compact(n: number) {
  if (n < 1000) return String(Math.round(n));
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: n < 10_000 ? 1 : n < 1_000_000 ? 0 : 1 }).format(n);
}

export const whole = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n));

/** A countable noun, singular for exactly one: what `whole(n)` shows decides it. */
export const plural = (n: number, one: string, many: string) => (Math.round(n) === 1 ? one : many);

/** "1 sign-in", "4 sign-ins". */
export const count = (n: number, one: string, many: string) => `${whole(n)} ${plural(n, one, many)}`;

/** A length of time: "45s", "3m 20s", "1h 5m". */
export function duration(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m${s % 60 ? ` ${s % 60}s` : ""}`;
  return `${Math.floor(s / 3600)}h${Math.floor((s % 3600) / 60) ? ` ${Math.floor((s % 3600) / 60)}m` : ""}`;
}

export function ago(date: Date | string) {
  const s = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function shortDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** When something runs: "Dec 1 to Dec 23, 2026", "since Dec 1, 2026", "until Dec 23, 2026", or null with no dates. */
export function runs(start: Date | string | null, end: Date | string | null) {
  if (!start) return end ? `until ${shortDate(end)}` : null;
  if (!end) return `since ${shortDate(start)}`;
  const [a, b] = [new Date(start), new Date(end)];
  const from = a.getFullYear() === b.getFullYear() ? a.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : shortDate(a);
  return `${from} to ${shortDate(b)}`;
}

/** The parts that exist, joined with commas, starting with a capital: "Northside, until Dec 23, 2026". */
export const line = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase());

/** Days left until a date, or null when there is no end date. */
export function daysLeft(end: Date | string | null) {
  if (!end) return null;
  return Math.ceil((new Date(end).getTime() - Date.now()) / 86_400_000);
}

/** Reads a typed number the way people write it: "1,200", "$4.50", "5k", "1.5m". Null when empty or not a number. */
export function parseAmount(raw: string | null | undefined): number | null {
  const m = String(raw ?? "").trim().toLowerCase().replace(/[$,_\s]/g, "").match(/^(\d*\.?\d+)([km]?)$/);
  if (!m) return null;
  return Number(m[1]) * (m[2] === "k" ? 1_000 : m[2] === "m" ? 1_000_000 : 1);
}
