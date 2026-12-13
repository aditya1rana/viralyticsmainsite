"use client";

import { useActionState, useState } from "react";
import type { ActionResult } from "@/lib/server/result";
import { Submit } from "@/components/app/ui";

type Action = (prev: unknown, form: FormData) => Promise<ActionResult>;

/**
 * A reject or decline button that first asks why. The reason goes to the clipper: shown on their
 * page and in the Discord DM. Leaving it empty still rejects, without a reason. With `tone="go"` it's
 * the same box for a positive decision with a note (approving with feedback).
 */
export function RejectWithReason({
  action,
  fields,
  label = "Reject",
  placeholder = "Why? The clipper sees this",
  className = "",
  wide = false,
  tone = "danger",
}: {
  action: Action;
  fields: Record<string, string>;
  label?: React.ReactNode;
  placeholder?: string;
  className?: string;
  /** Fill the parent's width (in a card) rather than sit inline (in a table row). */
  wide?: boolean;
  tone?: "danger" | "go";
}) {
  const go = tone === "go";
  const [open, setOpen] = useState(false);
  const [state, run] = useActionState(async (prev: ActionResult | null, form: FormData) => {
    const result = await action(prev, form);
    if (result.ok) setOpen(false);
    return result;
  }, null);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full transition-colors ${go ? "text-mute hover:text-bone" : "border border-blood/50 text-[#ff8b70] hover:bg-blood/10"} ${wide ? "h-9 w-full text-[0.875rem]" : "h-8 px-3 text-[0.8125rem]"} ${className}`}
      >
        {label}
      </button>
    );
  }
  return (
    <form action={run} className={`${wide ? "col-span-full w-full" : "inline-block w-72 text-left"} space-y-2 rounded-2xl border ${go ? "border-line-2" : "border-blood/40"} bg-ink/80 p-2.5`}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <textarea
        name="note"
        rows={2}
        maxLength={500}
        autoFocus
        placeholder={placeholder}
        className="field !h-auto min-h-[3.5rem] w-full resize-y !py-2 !text-[0.875rem]"
      />
      <div className="flex items-center gap-2">
        <Submit variant={go ? "primary" : "danger"} className="!h-8 !px-3 !text-[0.8125rem]">
          {label}
        </Submit>
        <button type="button" onClick={() => setOpen(false)} className="label px-1 text-mute hover:text-bone">
          Cancel
        </button>
      </div>
      {state && !state.ok && <p className="label text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}
