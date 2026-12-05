"use client";

import { useFormStatus } from "react-dom";
import { Check, AlertCircle, Loader2 } from "lucide-react";
import type { ActionResult } from "@/lib/server/result";

export function Submit({
  children,
  pendingText,
  variant = "primary",
  className = "",
  disabled,
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "ghost" | "light" | "danger";
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-signal text-ink hover:bg-ember",
    light: "bg-bone text-ink hover:bg-white",
    ghost: "border border-line-2 text-bone hover:border-bone/40",
    danger: "border border-blood/50 text-[#ff8b70] hover:bg-blood/10",
  }[variant];
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[0.9375rem] font-medium transition-[background,border-color,opacity,transform] duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 ${styles} ${className}`}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

export function Result({ state }: { state: ActionResult<unknown> | null }) {
  if (!state) return null;
  if (state.ok && !state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`mt-3 flex items-start gap-2 text-[0.9rem] leading-snug ${state.ok ? "text-go" : "text-[#ff9a80]"}`}
    >
      {state.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
      <span>{state.ok ? state.message : state.error}</span>
    </p>
  );
}
