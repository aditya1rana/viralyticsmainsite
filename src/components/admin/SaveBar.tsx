"use client";

import { useEffect, useRef, useState } from "react";
import { Result, Submit } from "@/components/app/ui";

/**
 * The save button of a long form. It rests at the form's end; once something is changed it lifts off and
 * follows along at the foot of the screen (above the phone tab bar), so the button is never far away.
 */
export function SaveBar({ pending, label, state }: { pending: boolean; label: string; state: React.ComponentProps<typeof Result>["state"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);
  const [seen, setSeen] = useState(state);
  const [told, setTold] = useState(false);
  // A new answer from the server: show it, and a successful one means nothing is left to save.
  if (state !== seen) {
    setSeen(state);
    setTold(Boolean(state));
    if (state?.ok) setDirty(false);
  }
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const changed = () => {
      setDirty(true);
      setTold(false);
    };
    form.addEventListener("input", changed);
    return () => form.removeEventListener("input", changed);
  }, []);
  const up = dirty || pending || told;
  return (
    <div
      ref={ref}
      className={`z-20 mt-10 flex items-center justify-between gap-4 rounded-[18px] transition-[background-color,box-shadow,padding] duration-300 [&_p]:!mt-0 ${
        up ? "dm-rise sticky bottom-[calc(var(--tabbar)+10px)] bg-panel-3 p-2.5 pl-5 shadow-[0_18px_50px_rgba(0,0,0,0.6)]" : ""
      }`}
    >
      {up && (
        <div className="min-w-0 flex-1" aria-live="polite">
          {told ? <Result state={state} /> : <p className="text-[0.9375rem] text-mute">{pending ? "Saving your changes" : "Unsaved changes"}</p>}
        </div>
      )}
      <Submit pendingText="Saving" pending={pending} className="!h-12 shrink-0 !px-6">
        {label}
      </Submit>
    </div>
  );
}
