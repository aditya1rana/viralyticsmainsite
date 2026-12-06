"use client";

import { useActionState } from "react";
import { createClientAction, resetClientPasswordAction } from "@/app/actions/bot";
import { Result, Submit, useKeptForm } from "@/components/app/ui";

type CampaignOption = { id: string; name: string; status: string };

/** Campaign checkboxes for choosing what a client can see. */
export function CampaignPicker({ campaigns, selected = [] }: { campaigns: CampaignOption[]; selected?: string[] }) {
  if (!campaigns.length) return <p className="text-[0.9rem] text-mute">No campaigns yet.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {campaigns.map((c) => (
        <label key={c.id} className="cursor-pointer">
          <input type="checkbox" name="campaignIds" value={c.id} defaultChecked={selected.includes(c.id)} className="peer sr-only" />
          <span className="inline-flex h-9 items-center gap-2 rounded-full border border-line-2 px-3.5 text-[0.875rem] text-mute transition-colors peer-checked:border-signal peer-checked:bg-signal/10 peer-checked:text-bone peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-signal">
            {c.name}
            <span className="text-[0.75rem] text-dim">{c.status === "ACTIVE" ? "live" : c.status.toLowerCase()}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

/** Shown once after creating a client or resetting a password: the only time the password is visible. */
function Credentials({ username, password }: { username: string; password: string }) {
  return (
    <div className="mt-4 rounded-2xl border border-signal/40 bg-signal/[0.06] p-4">
      <p className="text-[0.9rem] text-bone">Send these to the client now. The password isn&apos;t shown again.</p>
      <dl className="mt-3 grid gap-2 text-[0.9375rem] sm:grid-cols-2">
        <div>
          <dt className="text-mute">Username</dt>
          <dd className="select-all font-mono text-bone">{username}</dd>
        </div>
        <div>
          <dt className="text-mute">Password</dt>
          <dd className="select-all font-mono text-bone">{password}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[0.85rem] text-mute">They sign in at /client on the brand site.</p>
    </div>
  );
}

export function NewClientForm({ campaigns }: { campaigns: CampaignOption[] }) {
  const { state, pending, form } = useKeptForm(createClientAction, { resetOnSuccess: true });
  return (
    <form {...form} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label mb-1.5 block text-mute">Client name</span>
          <input name="displayName" required maxLength={60} placeholder="ZLarp" className="field" />
        </label>
        <label className="block">
          <span className="label mb-1.5 block text-mute">Email (optional)</span>
          <input name="email" type="email" maxLength={120} className="field" />
        </label>
      </div>
      <div>
        <span className="label mb-1.5 block text-mute">Campaigns they can see</span>
        <CampaignPicker campaigns={campaigns} />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">{state && !state.ok && <Result state={state} />}</div>
        <Submit pendingText="Creating" pending={pending}>Create client login</Submit>
      </div>
      {state?.ok && state.data && <Credentials username={state.data.username} password={state.data.password} />}
    </form>
  );
}

export function ResetPasswordForm({ id }: { id: string }) {
  const [state, run] = useActionState(resetClientPasswordAction, null);
  return (
    <form action={run} onSubmit={(e) => !window.confirm("Make a new password? The old one stops working and they're signed out.") && e.preventDefault()}>
      <input type="hidden" name="id" value={id} />
      <Submit variant="ghost">Make a new password</Submit>
      {state && !state.ok && <Result state={state} />}
      {state?.ok && state.data && <Credentials username={state.data.username} password={state.data.password} />}
    </form>
  );
}
