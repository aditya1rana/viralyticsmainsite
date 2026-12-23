"use client";

import { useEffect, useRef, useState } from "react";
import { parseAmount, whole } from "@/lib/format";

/**
 * A money cap that is saved as a view cap. Pay is worked out from views (and the bot reads the
 * view caps), so typing "most one clip can earn" fills in the matching paid-views box, and
 * changing the views box, the rate or the bonus updates the amount shown here.
 */
export function PayCapField({
  viewsName,
  withBonus,
  label,
  hint,
  currency,
}: {
  /** The paid-views input in the same form that this amount drives. */
  viewsName: "maxViewsPerVideo" | "maxViewsPerCreator";
  /** The per-clip bonus counts toward one clip's pay, not toward a clipper's view pay. */
  withBonus: boolean;
  label: string;
  hint?: string;
  currency?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [derived, setDerived] = useState("");
  const [rate, setRate] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  const read = (name: string) => {
    const el = ref.current?.form?.elements.namedItem(name);
    return el instanceof HTMLInputElement ? parseAmount(el.value) ?? 0 : 0;
  };

  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const sync = () => {
      const cpm = read("cpmRate");
      const bonus = withBonus ? read("payPerApproved") : 0;
      const views = read(viewsName);
      setRate(cpm);
      setDerived(cpm > 0 && views > 0 ? String(Math.round(((views / 1000) * cpm + bonus) * 100) / 100) : "");
    };
    sync();
    const onInput = (e: Event) => {
      const name = (e.target as HTMLInputElement | null)?.name;
      if (name === "cpmRate" || name === "payPerApproved" || name === viewsName) {
        setTyped(null);
        setNote(null);
        sync();
      }
    };
    form.addEventListener("input", onInput);
    return () => form.removeEventListener("input", onInput);
  }, [viewsName, withBonus]);

  const onChange = (value: string) => {
    setTyped(value);
    const views = ref.current?.form?.elements.namedItem(viewsName);
    if (!(views instanceof HTMLInputElement) || rate <= 0) return;
    const amount = parseAmount(value);
    if (!value.trim()) {
      views.value = "";
      setNote(null);
      return;
    }
    if (amount == null) return setNote("Type an amount, like 25 or 12.50.");
    const bonus = withBonus ? read("payPerApproved") : 0;
    if (amount <= bonus) return setNote("Must be more than the bonus per approved clip.");
    const capViews = Math.max(1, Math.round(((amount - bonus) / rate) * 1000));
    views.value = String(capViews);
    setNote(`Pays up to ${whole(capViews)} views.`);
  };

  return (
    <label className="fcell block min-w-0">
      <span className="mb-2 block text-[0.9375rem] leading-snug text-mute">
        {label}
        {currency ? ` (${currency})` : ""}
      </span>
      <input
        ref={ref}
        inputMode="decimal"
        value={typed ?? derived}
        onChange={(e) => onChange(e.target.value)}
        disabled={rate <= 0}
        placeholder={rate > 0 ? "No cap" : "Set a rate per 1,000 views first"}
        className="field disabled:opacity-60"
      />
      {(note || hint) && <span className="mt-1.5 block text-[0.875rem] leading-snug text-dim">{note ?? hint}</span>}
    </label>
  );
}
