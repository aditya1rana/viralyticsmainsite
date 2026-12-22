"use client";

import { useId, useState } from "react";
import { COLLECTING_ANALYTICS } from "@/lib/clipAnalytics";

/**
 * The campaign status select plus the "Analytics needed" box. With the box on, clippers are asked for
 * each clip's analytics as soon as it's approved, under any status. "Collecting analytics" saves as
 * paused with the box on. Give it a key from the saved values so it resets when the status changes
 * elsewhere on the page (the Pause or Collect analytics buttons).
 */
export function StatusPicker({ status, analyticsRequired, hint, className = "" }: { status: string; analyticsRequired: boolean; hint?: string; className?: string }) {
  const id = useId();
  const [value, setValue] = useState(status === "PAUSED" && analyticsRequired ? COLLECTING_ANALYTICS : status);
  const [needed, setNeeded] = useState(analyticsRequired);
  const collecting = value === COLLECTING_ANALYTICS;
  return (
    <div className={`fcell min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-2 block truncate text-[0.9375rem] text-mute">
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
      <div>
      {hint && <span className="mt-1.5 block text-[0.875rem] text-dim">{hint}</span>}
      <label className="mt-1 flex min-h-11 items-center gap-3 text-[0.9375rem] text-mute">
        <input
          type="checkbox"
          name="analyticsRequired"
          checked={collecting || needed}
          disabled={collecting}
          onChange={(e) => setNeeded(e.target.checked)}
        />
        Analytics needed
      </label>
      {(collecting || needed) && (
        <span className="block text-[0.875rem] text-dim">Clippers upload each clip&apos;s analytics once it&apos;s approved. Their earnings here wait until you approve them.</span>
      )}
      </div>
    </div>
  );
}
