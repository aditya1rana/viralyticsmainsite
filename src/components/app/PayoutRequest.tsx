"use client";

import { requestPayoutAction } from "@/app/actions/clipper";
import { Result, Submit, useKeptForm } from "@/components/app/ui";
import { money, shortDate } from "@/lib/format";

/** Ask to be paid the unpaid balance, saying where to send it. */
export function PayoutRequest({ unpaid, min, waiting, lastMethod }: { unpaid: number; min: number; waiting: { amount: number; at: Date } | null; lastMethod: string }) {
  const { state, pending, form } = useKeptForm(requestPayoutAction);
  if (waiting || state?.ok) {
    return (
      <div>
        <p className="text-[1.0625rem] text-bone">
          {waiting ? `Your request for ${money(waiting.amount, "USD", { cents: true })} from ${shortDate(waiting.at)} is with the team.` : state?.ok ? state.message : null}
        </p>
        <p className="mt-1 text-[0.9688rem] text-mute">You&apos;ll get a Discord DM when it&apos;s sent. It shows under Payouts below as pending until then.</p>
      </div>
    );
  }
  const enough = unpaid >= min;
  return (
    <form {...form}>
      <div className="flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1">
          <span className="text-[0.9375rem] text-mute">Where should we send it?</span>
          <input
            name="paymentMethod"
            defaultValue={lastMethod}
            required
            minLength={3}
            maxLength={200}
            disabled={!enough}
            placeholder="PayPal email, UPI ID or crypto wallet"
            className="field mt-2 !h-12"
          />
        </label>
        <Submit pending={pending} disabled={!enough} pendingText="Requesting" className="!h-12 !px-6">
          Request {money(unpaid, "USD", { cents: true })}
        </Submit>
      </div>
      <Result state={state} />
      {!enough && <p className="mt-3 text-[0.9375rem] text-dim">You can request a payout once you have {money(min, "USD")} unpaid.</p>}
    </form>
  );
}
