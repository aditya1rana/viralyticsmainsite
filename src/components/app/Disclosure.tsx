"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

/** A block that's always open on wide screens and tucked behind one button on narrow ones. */
export function Disclosure({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-signal text-[0.9688rem] font-medium text-ink transition-colors hover:bg-ember xl:hidden"
      >
        {open ? "Close" : label}
        <ChevronDown className={`h-4 w-4 transition-transform duration-300 ease-[var(--ease-out-expo)] ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <div className={open ? "dm-rise mt-6" : "hidden xl:block"}>{children}</div>
    </div>
  );
}
