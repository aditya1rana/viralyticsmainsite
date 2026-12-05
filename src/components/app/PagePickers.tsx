"use client";

import { useId, useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { AUDIENCES, NICHES, NICHE_KEYWORDS, isAudience, isNiche } from "@/lib/platforms";

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, " ");

/** Searchable niche choice. Writes the niche key to a hidden input called `name`. */
export function NichePicker({ name, defaultValue }: { name: string; defaultValue?: string | null }) {
  const [value, setValue] = useState(defaultValue && isNiche(defaultValue) ? defaultValue : "");
  const [query, setQuery] = useState("");
  const labelId = useId();
  const shown = useMemo(() => {
    const q = norm(query).trim();
    if (!q) return NICHES;
    const words = q.split(/\s+/);
    return NICHES.filter(([k, label]) => {
      const hay = norm(`${label} ${NICHE_KEYWORDS[k] ?? ""}`);
      return words.every((w) => hay.includes(w));
    });
  }, [query]);
  const fallback = NICHES.filter(([k]) => k === "GENERAL" || k === "OTHER" || k === "UNKNOWN");

  return (
    <div>
      <p id={labelId} className="mb-1.5 text-[0.875rem] text-mute">
        What is the page about?
      </p>
      <input type="hidden" name={name} value={value} />
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // Enter picks the first match instead of submitting the form.
            if (e.key === "Enter") {
              e.preventDefault();
              if (shown[0]) setValue(shown[0][0]);
            }
          }}
          placeholder="Search niches, like podcast, gym or anime"
          aria-label="Search niches"
          className="field !pl-10"
          autoComplete="off"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-dim hover:text-bone" aria-label="Clear search">
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="mt-2.5 flex max-h-[11.5rem] flex-wrap content-start gap-1.5 overflow-y-auto pr-1">
        {(shown.length ? shown : fallback).map(([k, label]) => {
          const on = value === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setValue(k)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[0.875rem] transition-colors ${
                on ? "border-signal bg-signal text-ink" : "border-line-2 text-bone/85 hover:border-bone/35 hover:text-bone"
              }`}
            >
              {on && <Check className="h-3.5 w-3.5" aria-hidden />}
              {label}
            </button>
          );
        })}
      </div>
      {!shown.length && <p className="mt-2 text-[0.85rem] text-dim">No niche matches that. Pick General, Other or Not sure.</p>}
    </div>
  );
}

/** Country tier of the page's viewers. Writes the tier key to a hidden input called `name`. */
export function AudiencePicker({ name, defaultValue }: { name: string; defaultValue?: string | null }) {
  const [value, setValue] = useState(defaultValue && isAudience(defaultValue) ? defaultValue : "");
  const labelId = useId();
  return (
    <div>
      <p id={labelId} className="mb-1.5 text-[0.875rem] text-mute">
        Where are most of its viewers?
      </p>
      <input type="hidden" name={name} value={value} />
      <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-2 gap-2">
        {AUDIENCES.map(([k, label, note]) => {
          const on = value === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setValue(k)}
              className={`rounded-2xl border px-3.5 py-3 text-left transition-colors ${on ? "border-signal bg-signal/[0.09]" : "border-line-2 hover:border-bone/35"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium text-bone">{label}</span>
                <span className={`grid h-4 w-4 place-items-center rounded-full border ${on ? "border-signal bg-signal text-ink" : "border-line-2"}`} aria-hidden>
                  {on && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
              </span>
              <span className="mt-1 block text-[0.8rem] leading-snug text-mute">{note}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[0.8rem] text-dim">Check your Instagram, TikTok or YouTube analytics for top countries.</p>
    </div>
  );
}
