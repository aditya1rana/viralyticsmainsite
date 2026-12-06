"use client";

import { Result, Submit, useKeptForm } from "@/components/app/ui";
import type { ActionResult } from "@/lib/server/result";

type Action = (prev: unknown, form: FormData) => Promise<ActionResult>;

/** A form posting to one action, with the saved/error line and a save button pinned at the bottom. */
export function ActionForm({ action, children, submit = "Save changes", hidden }: { action: Action; children: React.ReactNode; submit?: string; hidden?: Record<string, string> }) {
  const { state, pending, form } = useKeptForm(action);
  return (
    <form {...form}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-4 rounded-2xl border border-line-2 bg-ink/90 px-4 py-3 backdrop-blur">
        <div className="min-w-0 flex-1">
          <Result state={state} />
        </div>
        <Submit pendingText="Saving" pending={pending}>
          {submit}
        </Submit>
      </div>
    </form>
  );
}
