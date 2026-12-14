"use client";

import { useId, useState } from "react";
import { COLLECTING_ANALYTICS } from "@/lib/clipAnalytics";

/**
 * The campaign status select plus the "Analytics needed" box. With the box on, clippers are asked for
 * each clip's analytics as soon as it's approved, under any status. "Collecting analytics" saves as
 * paused with the box on. Give it a key from the saved values so it resets when the status changes
 * elsewhere on the page (the Pause or Collect analytics buttons).
 */
export function StatusPicker({ status, analyticsRequired, hint }: { status: string; analyticsRequired: boolean; hint?: string }) {
  const id = useId();
  const [value, setValue] = useState(status === "PAUSED" && analyticsRequired ? COLLECTING_ANALYTICS : status);
  const [needed, setNeeded] = useState(analyticsRequired);
  const collecting = value === COLLECTING_ANALYTICS;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label mb-1.5 block truncate text-mute">
        Status
      </label>
      <select id={id} name="status" value={value} onChange={(e) => setValue(e.target.value)} className="field">
        <option value="DRAFT">Draft (hidden)</option>
        <option value="ACTIVE">Live</option>
        <option value="PAUSED">Paused</option>
        <option value={COLLECTING_ANALYTICS}>Collecting analytics</option>
        <option value="CLOSED">Ended</option>
        <option value="ARCHIVED">Archived</option>
      </select>
      {hint && <span className="label mt-1.5 block text-dim">{hint}</span>}
      <label className="mt-2 flex items-center gap-2 text-[0.85rem] text-mute">
        <input
          type="checkbox"
          name="analyticsRequired"
          checked={collecting || needed}
          disabled={collecting}
          onChange={(e) => setNeeded(e.target.checked)}
          className="h-4 w-4 accent-[var(--signal)]"
        />
        Analytics needed
      </label>
      {(collecting || needed) && (
        <span className="label mt-1 block text-dim">Clippers upload each clip&apos;s analytics once it&apos;s approved. Their earnings here wait until you approve them.</span>
      )}
    </div>
  );
}
