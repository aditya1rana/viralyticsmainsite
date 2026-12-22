"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/lib/server/result";
import { Submit } from "@/components/app/ui";

type Action = (prev: unknown, form: FormData) => Promise<ActionResult>;

/** Buttons that repeat down a list: compact with a mouse, finger-sized on touch screens. */
export const smallButton = "!h-9 !px-4 !text-[0.9rem] pointer-coarse:!h-11";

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
      <Submit variant={variant} className={small ? smallButton : "!h-12"}>
        {children}
      </Submit>
      {state && !state.ok && <p role="alert" className="mt-1.5 max-w-[16rem] text-[0.875rem] leading-snug text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}
