import { TabStrip } from "./TabStrip";

/** Status tabs that keep the other query filters and the scroll position. */
export function Tabs({
  base,
  param,
  value,
  options,
  query,
  counts,
  label,
}: {
  base: string;
  param: string;
  value: string;
  options: readonly (readonly [string, string])[];
  query: Record<string, string | undefined>;
  /** How many each option holds, already formatted. */
  counts?: Record<string, string>;
  label?: string;
}) {
  const href = (v: string) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries(query)) if (val && k !== param && k !== "page") q.set(k, val);
    if (v !== "ALL") q.set(param, v);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  return <TabStrip value={value} label={label} items={options.map(([key, text]) => ({ key, label: text, href: href(key), count: counts?.[key] }))} />;
}

export const qs = (base: string, query: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "" && v !== "ALL" && !(k === "page" && Number(v) <= 1)) q.set(k, String(v));
  const s = q.toString();
  return s ? `${base}?${s}` : base;
};

/** The filter row above a list: tabs, then a search form that sits beside them when there's room. */
export function FilterRow({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between xl:gap-8 [&>form]:shrink-0 [&>nav]:xl:flex-1">{children}</div>;
}

/** The search form's shape. On phones a select has its own row above the text box and button; from tablets up it's one line. */
export const searchForm =
  "grid grid-cols-[minmax(0,1fr)_auto] gap-2 [&:has(input:not([type=hidden]))_select]:col-span-2 [&_.field]:!h-11 sm:flex [&_input.field]:min-w-0 sm:[&_input.field]:!w-60";
export const searchButton = "h-11 rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone transition-colors hover:border-bone/40";
