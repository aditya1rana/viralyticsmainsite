"use client";

import { createPayoutAction } from "@/app/actions/admin";
import { Result, Submit, useKeptForm } from "@/components/app/ui";

export function PayoutForm({ campaigns }: { campaigns: { id: string; name: string }[] }) {
  const { state, pending, form } = useKeptForm(createPayoutAction, { resetOnSuccess: true });
  return (
    <form {...form} className="grid gap-3 sm:grid-cols-2">
      <label className="block sm:col-span-2">
        <span className="label mb-1.5 block text-mute">Clipper&apos;s Discord user id</span>
        <input name="userId" required inputMode="numeric" placeholder="e.g. 712345678901234567" className="field" />
      </label>
      <label className="block">
        <span className="label mb-1.5 block text-mute">Amount</span>
        <input name="amount" required inputMode="decimal" placeholder="120.00" className="field" />
      </label>
      <label className="block">
        <span className="label mb-1.5 block text-mute">Currency</span>
        <input name="currency" defaultValue="USD" maxLength={3} className="field uppercase" />
      </label>
      <label className="block sm:col-span-2">
        <span className="label mb-1.5 block text-mute">Campaign</span>
        <select name="campaignId" className="field" defaultValue="">
          <option value="">General (no campaign)</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label mb-1.5 block text-mute">Method</span>
        <input name="paymentMethod" placeholder="PayPal, Wise, USDT" className="field" />
      </label>
      <label className="block">
        <span className="label mb-1.5 block text-mute">Note</span>
        <input name="note" className="field" />
      </label>
      <div className="sm:col-span-2">
        <Submit pendingText="Adding" pending={pending}>Add payout</Submit>
        <Result state={state} />
      </div>
    </form>
  );
}
