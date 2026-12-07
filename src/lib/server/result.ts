import { refresh } from "next/cache";

/** What a form action reports back to the page. */
export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; error: string; data?: T };

/** An expected, user-facing failure (bad input, rule not met). Anything else is a bug and is logged. */
export class UserError extends Error {}

/** Runs a server action body: expected failures become messages, success refreshes the page. */
export async function attempt<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    const result = await fn();
    // Re-render the page the form is on so lists and totals show the change.
    if (result.ok) refresh();
    return result;
  } catch (err) {
    if (err instanceof UserError) return { ok: false, error: err.message };
    // redirect() and notFound() throw on purpose; let Next handle them.
    if (err && typeof err === "object" && "digest" in err) throw err;
    console.error("[action]", err);
    return { ok: false, error: "Something went wrong on our side. Try again in a minute." };
  }
}
