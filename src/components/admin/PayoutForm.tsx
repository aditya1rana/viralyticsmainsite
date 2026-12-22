"use client";

import { createPayoutAction } from "@/app/actions/admin";
import { Result, Submit, useKeptForm } from "@/components/app/ui";
import { Field } from "./CampaignQuickEdit";

export function PayoutForm({ campaigns }: { campaigns: { id: string; name: string }[] }) {
  const { state, pending, form } = useKeptForm(createPayoutAction, { resetOnSuccess: true });
  return (
    <form {...form}>
      <div className="fgrid grid-cols-2 gap-x-4 sm:gap-x-6 lg:grid-cols-4">
        <Field label="Clipper's Discord user id" className="col-span-2">
          <input name="userId" required inputMode="numeric" placeholder="e.g. 712345678901234567" className="field" />
        </Field>
        <Field label="Amount">
          <input name="amount" required inputMode="decimal" placeholder="120.00" className="field" />
        </Field>
        <Field label="Currency">
          <input name="currency" defaultValue="USD" maxLength={3} className="field uppercase" />
        </Field>
        <Field label="Campaign" className="col-span-2">
          <select name="campaignId" className="field" defaultValue="">
            <option value="">General (no campaign)</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Method">
          <input name="paymentMethod" placeholder="PayPal, Wise, USDT" className="field" />
        </Field>
        <Field label="Note">
          <input name="note" className="field" />
        </Field>
      </div>
      <div className="mt-7">
        <Submit pendingText="Adding" pending={pending} className="!h-12 w-full !px-6 sm:w-auto">
          Add payout
        </Submit>
        <Result state={state} />
      </div>
    </form>
  );
}
