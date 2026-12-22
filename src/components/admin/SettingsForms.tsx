"use client";

import { useKeptForm } from "@/components/app/ui";
import { SaveBar } from "./SaveBar";
import type { ActionResult } from "@/lib/server/result";

type Action = (prev: unknown, form: FormData) => Promise<ActionResult>;

/** A form posting to one action, with the saved/error line and a save button pinned at the bottom. */
export function ActionForm({ action, children, submit = "Save changes", hidden }: { action: Action; children: React.ReactNode; submit?: string; hidden?: Record<string, string> }) {
  const { state, pending, form } = useKeptForm(action);
  return (
    <form {...form}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <SaveBar pending={pending} label={submit} state={state} />
    </form>
  );
}
