"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/lib/server/result";
import { Submit } from "@/components/app/ui";

type Action = (prev: unknown, form: FormData) => Promise<ActionResult>;

/** A one-button form: hidden fields plus a submit, with an optional confirm. */
export function ActionButton({
  action,
  fields,
  children,
  variant = "ghost",
  confirm,
  small = true,
}: {
  action: Action;
  fields: Record<string, string>;
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "light" | "danger";
  confirm?: string;
  small?: boolean;
}) {
  const [state, run] = useActionState(action, null);
  return (
    <form action={run} onSubmit={(e) => confirm && !window.confirm(confirm) && e.preventDefault()} className="inline-block">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <Submit variant={variant} className={small ? "!h-8 !px-3 !text-[0.8125rem]" : ""}>
        {children}
      </Submit>
      {state && !state.ok && <p className="label mt-1 max-w-[14rem] text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}
