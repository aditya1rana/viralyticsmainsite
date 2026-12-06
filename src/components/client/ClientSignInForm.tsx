"use client";

import { clientSignInAction } from "@/app/actions/bot";
import { Result, Submit, useKeptForm } from "@/components/app/ui";

export function ClientSignInForm() {
  const { state, pending, form } = useKeptForm(clientSignInAction);
  return (
    <form {...form} className="mt-8 space-y-4 rounded-[22px] bg-panel p-6 ring-1 ring-line">
      <label className="block">
        <span className="label mb-1.5 block text-mute">Username</span>
        <input name="username" required autoComplete="username" autoCapitalize="none" spellCheck={false} className="field" />
      </label>
      <label className="block">
        <span className="label mb-1.5 block text-mute">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className="field" />
      </label>
      <Submit pendingText="Signing in" pending={pending} className="w-full">
        Sign in
      </Submit>
      <Result state={state} />
    </form>
  );
}
