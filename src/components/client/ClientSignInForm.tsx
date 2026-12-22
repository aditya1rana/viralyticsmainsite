"use client";

import { useState } from "react";
import { clientSignInAction } from "@/app/actions/bot";
import { Result, Submit, useKeptForm } from "@/components/app/ui";

export function ClientSignInForm() {
  const { state, pending, form } = useKeptForm(clientSignInAction);
  const [seen, setSeen] = useState(false);
  return (
    <form {...form} className="mt-9 space-y-5">
      <label className="block">
        <span className="mb-2 block text-[0.9375rem] text-mute">Username</span>
        <input name="username" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="field !h-12" />
      </label>
      <div>
        <label htmlFor="client-password" className="mb-2 block text-[0.9375rem] text-mute">
          Password
        </label>
        <div className="relative">
          <input id="client-password" name="password" type={seen ? "text" : "password"} required autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="field !h-12 !pr-20" />
          <button type="button" onClick={() => setSeen(!seen)} aria-pressed={seen} aria-label="Show password" className="absolute inset-y-0 right-0 px-4 text-[0.9375rem] text-mute transition-colors hover:text-bone">
            {seen ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      <Submit pendingText="Signing in" pending={pending} className="!h-12 w-full">
        Sign in
      </Submit>
      <Result state={state} />
    </form>
  );
}
