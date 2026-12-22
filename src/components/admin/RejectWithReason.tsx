"use client";

import { useActionState, useState } from "react";
import type { ActionResult } from "@/lib/server/result";
import { Submit } from "@/components/app/ui";
import { smallButton } from "./ActionButton";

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
        className={`inline-flex items-center justify-center gap-1.5 rounded-full transition-colors ${go ? "text-mute hover:text-bone" : "border border-blood/50 text-[#ff8b70] hover:bg-blood/10"} ${wide ? "h-10 w-full text-[0.9rem] pointer-coarse:h-11" : "h-9 px-4 text-[0.9rem] pointer-coarse:h-11"} ${className}`}
      >
        {label}
      </button>
    );
  }
  return (
    <form action={run} className={`dm-rise ${wide ? "col-span-full w-full" : "inline-block w-72 max-w-full text-left"} space-y-2.5 border-l-2 pl-3 ${go ? "border-go" : "border-[#ff7a5c]"}`}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <textarea
        name="note"
        rows={2}
        maxLength={500}
        autoFocus
        placeholder={placeholder}
        aria-label={placeholder}
        className="field !h-auto min-h-[4.5rem] w-full resize-y !py-2.5"
      />
      <div className="flex items-center gap-2">
        <Submit variant={go ? "primary" : "danger"} className={smallButton}>
          {label}
        </Submit>
        <button type="button" onClick={() => setOpen(false)} className="h-9 px-3 text-[0.9rem] text-mute hover:text-bone pointer-coarse:h-11">
          Cancel
        </button>
      </div>
      {state && !state.ok && <p role="alert" className="text-[0.875rem] text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}
