"use client";

import { quickSaveCampaignAction } from "@/app/actions/admin";
import { Result, Submit, useKeptForm } from "@/components/app/ui";
import { PayCapField } from "./PayCapField";

export type QuickValues = {
  id: string;
  name: string;
  status: string;
  currency: string;
  budget: number | null;
  cpm: number | null;
  payPerApproved: number | null;
  minViewsPerVideo: number | null;
  maxViewsPerVideo: number | null;
  maxViewsPerCreator: number | null;
  maxSubmissionsPerUser: number | null;
  maxTotalSubmissions: number | null;
};

const num = (n: number | null) => (n == null || n === 0 ? "" : String(n));

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="label mb-1.5 block truncate text-mute">{label}</span>
      {children}
      {hint && <span className="label mt-1 block truncate text-dim">{hint}</span>}
    </label>
  );
}

/** The settings people change most, edited in place on the campaign page. */
export function CampaignQuickEdit({ c }: { c: QuickValues }) {
  const { state, pending, form } = useKeptForm(quickSaveCampaignAction);
  return (
    <form {...form}>
      <input type="hidden" name="id" value={c.id} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <div className="col-span-2 md:col-span-3 xl:col-span-3">
          <Field label="Campaign name">
            <input name="name" required maxLength={90} defaultValue={c.name} className="field" />
          </Field>
        </div>
        <Field label="Status">
          <select name="status" defaultValue={c.status} className="field">
            <option value="DRAFT">Draft (hidden)</option>
            <option value="ACTIVE">Live</option>
            <option value="PAUSED">Paused</option>
            <option value="CLOSED">Ended</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </Field>
        <Field label={`Budget (${c.currency})`} hint="Empty means no cap">
          <input name="contractValue" inputMode="decimal" defaultValue={c.budget ?? ""} placeholder="No cap" className="field" />
        </Field>
        <Field label={`Rate per 1,000 views (${c.currency})`}>
          <input name="cpmRate" inputMode="decimal" defaultValue={c.cpm ?? ""} placeholder="Not set" className="field" />
        </Field>
        <Field label="Bonus per approved clip">
          <input name="payPerApproved" inputMode="decimal" defaultValue={c.payPerApproved ?? ""} placeholder="None" className="field" />
        </Field>
        <Field label="Minimum views per clip" hint="Empty or 0: no minimum">
          <input name="minViewsPerVideo" inputMode="numeric" defaultValue={num(c.minViewsPerVideo)} placeholder="No minimum" className="field" />
        </Field>
        <Field label="Paid views per clip, at most" hint="Empty or 0: no cap">
          <input name="maxViewsPerVideo" inputMode="numeric" defaultValue={num(c.maxViewsPerVideo)} placeholder="No cap" className="field" />
        </Field>
        <Field label="Paid views per clipper, at most" hint="Empty or 0: no cap">
          <input name="maxViewsPerCreator" inputMode="numeric" defaultValue={num(c.maxViewsPerCreator)} placeholder="No cap" className="field" />
        </Field>
        <PayCapField viewsName="maxViewsPerVideo" withBonus label="Most one clip can earn" currency={c.currency} />
        <PayCapField viewsName="maxViewsPerCreator" withBonus={false} label="Most one clipper can earn" currency={c.currency} />
        <Field label="Clips per clipper" hint="Empty: no limit">
          <input name="maxSubmissionsPerUser" inputMode="numeric" defaultValue={num(c.maxSubmissionsPerUser)} placeholder="No limit" className="field" />
        </Field>
        <Field label="Total clips" hint="Empty: no limit">
          <input name="maxTotalSubmissions" inputMode="numeric" defaultValue={num(c.maxTotalSubmissions)} placeholder="No limit" className="field" />
        </Field>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="min-w-0 flex-1">
          {state ? <Result state={state} /> : <p className="text-[0.875rem] text-dim">Everything else (brief, platforms, accounts, dates, Discord) is in the full editor.</p>}
        </div>
        <Submit pendingText="Saving" pending={pending}>
          Save changes
        </Submit>
      </div>
    </form>
  );
}
