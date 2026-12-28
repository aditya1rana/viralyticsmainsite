"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useId, useState } from "react";
import type { Faq } from "@/content/faq";

/**
 * Questions that open one at a time. Closed answers stay in the page (folded to no height, out of reach
 * of the keyboard and screen readers), so search engines and AI assistants can read every one of them.
 */
export function Accordion({ items, defaultOpen = 0 }: { items: Faq[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const base = useId();

  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <h3>
              <button
                type="button"
                id={`${base}-h-${i}`}
                aria-expanded={isOpen}
                aria-controls={`${base}-p-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-center gap-5 py-6 text-left"
              >
                <span className="label w-7 shrink-0 text-dim">{String(i + 1).padStart(2, "0")}</span>
                <span className={`flex-1 text-lg font-medium transition-colors sm:text-xl ${isOpen ? "text-bone" : "text-bone/85 group-hover:text-bone"}`}>
                  {item.q}
                </span>
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-all duration-300 ${
                    isOpen ? "rotate-45 border-signal bg-signal text-ink" : "border-line-2 text-mute"
                  }`}
                >
                  <Plus className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <div
              id={`${base}-p-${i}`}
              role="region"
              aria-labelledby={`${base}-h-${i}`}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-[400ms] ease-[var(--ease-out-expo)] motion-reduce:transition-none ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="max-w-3xl pb-7 pl-12 pr-12">
                  <p className="text-pretty leading-relaxed text-mute">{item.a}</p>
                  {item.link && (
                    <Link href={item.link.href} className="group/link mt-3 inline-flex min-h-11 items-center gap-2 text-bone transition-colors hover:text-ember">
                      <span className="link-u">{item.link.label}</span>
                      <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover/link:translate-x-1" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
