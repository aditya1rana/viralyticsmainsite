"use client";

import { useActionState } from "react";
import { createClientAction, resetClientPasswordAction } from "@/app/actions/bot";
import { Result, Submit, useKeptForm } from "@/components/app/ui";
import { Field } from "./CampaignQuickEdit";
import { Choice } from "./Choice";

type CampaignOption = { id: string; name: string; status: string };

/** Campaign checkboxes for choosing what a client can see. */
export function CampaignPicker({ campaigns, selected = [] }: { campaigns: CampaignOption[]; selected?: string[] }) {
  if (!campaigns.length) return <p className="text-[0.9rem] text-mute">No campaigns yet.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {campaigns.map((c) => (
        <Choice key={c.id} name="campaignIds" value={c.id} on={selected.includes(c.id)}>
          {c.name}
          <small>{c.status === "ACTIVE" ? "live" : c.status.toLowerCase()}</small>
        </Choice>
      ))}
    </div>
  );
}

/** Shown once after creating a client or resetting a password: the only time the password is visible. */
function Credentials({ username, password }: { username: string; password: string }) {
  return (
    <div className="dm-rise mt-6 border-l-2 border-signal pl-5">
      <p className="text-bone">Send these to the client now. The password isn&apos;t shown again.</p>
      <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4 text-[1.0625rem]">
        <div>
          <dt className="text-[0.9375rem] text-mute">Username</dt>
          <dd className="mt-0.5 select-all font-mono text-bone">{username}</dd>
        </div>
        <div>
          <dt className="text-[0.9375rem] text-mute">Password</dt>
          <dd className="mt-0.5 select-all font-mono text-bone">{password}</dd>
        </div>
      </dl>
      <p className="mt-4 text-[0.9375rem] text-mute">They sign in at /client on the brand site.</p>
    </div>
  );
}

export function NewClientForm({ campaigns }: { campaigns: CampaignOption[] }) {
  const { state, pending, form } = useKeptForm(createClientAction, { resetOnSuccess: true });
  return (
    <form {...form} className="space-y-7">
      <div>
        <div className="fgrid gap-x-6 sm:grid-cols-2">
          <Field label="Client name">
            <input name="displayName" required maxLength={60} placeholder="ZLarp" className="field" />
          </Field>
          <Field label="Email (optional)">
            <input name="email" type="email" maxLength={120} className="field" />
          </Field>
        </div>
      </div>
      <div>
        <span className="mb-3 block text-[0.9375rem] text-mute">Campaigns they can see</span>
        <CampaignPicker campaigns={campaigns} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Submit pendingText="Creating" pending={pending} className="!h-12 !px-6">Create client login</Submit>
        {state && !state.ok && <Result state={state} />}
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
