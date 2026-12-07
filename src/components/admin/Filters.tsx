import Link from "next/link";
import { LinkPending } from "./LinkPending";

/** Status tabs that keep the other query filters and the scroll position. */
export function Tabs({ base, param, value, options, query }: { base: string; param: string; value: string; options: readonly (readonly [string, string])[]; query: Record<string, string | undefined> }) {
  const href = (v: string) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries(query)) if (val && k !== param && k !== "page") q.set(k, val);
    if (v !== "ALL") q.set(param, v);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    <div className="flex flex-wrap gap-1.5" role="tablist">
      {options.map(([k, label]) => (
        <Link
          key={k}
          href={href(k)}
          scroll={false}
          role="tab"
          aria-selected={value === k}
          className={`inline-flex h-9 items-center whitespace-nowrap rounded-full px-4 text-[0.9rem] transition-colors ${value === k ? "bg-bone text-ink" : "border border-line-2 text-mute hover:text-bone"}`}
        >
          {label}
          <LinkPending />
        </Link>
      ))}
    </div>
  );
}

export const qs = (base: string, query: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "" && v !== "ALL" && !(k === "page" && Number(v) <= 1)) q.set(k, String(v));
  const s = q.toString();
  return s ? `${base}?${s}` : base;
};
