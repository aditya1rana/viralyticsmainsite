"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { useEdgeFade } from "@/components/app/EdgeFade";
import { LinkPending } from "./LinkPending";

export type TabItem = { key: string; label: string; href: string; count?: string };

/**
 * Filters as one line of words with an orange rule under the chosen one. The rule slides as soon as a word is
 * tapped, before the new list has loaded. On phones the line scrolls sideways and keeps the choice in view.
 */
export function TabStrip({ items, value, label = "Filter" }: { items: TabItem[]; value: string; label?: string }) {
  const [picked, setPicked] = useState(value);
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setPicked(value);
  }
  const strip = useRef<HTMLElement>(null);
  const id = useId();
  useEdgeFade(strip);
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>("[data-on]");
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [picked]);

  return (
    <motion.nav ref={strip} layoutScroll aria-label={label} className="edge-fade relative flex min-w-0 max-w-full gap-6 overflow-x-auto border-b border-line">
      {items.map((i) => {
        const on = picked === i.key;
        return (
          <Link
            key={i.key}
            href={i.href}
            scroll={false}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey) setPicked(i.key);
            }}
            data-on={on ? "" : undefined}
            aria-current={value === i.key ? "true" : undefined}
            className={`relative inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap text-[0.9875rem] outline-offset-[-3px] transition-colors duration-300 ${on ? "text-bone" : "text-mute hover:text-bone"}`}
          >
            {i.label}
            {i.count != null && <span className={`text-[0.85rem] tabular-nums transition-colors ${on ? "text-signal" : "text-dim"}`}>{i.count}</span>}
            <LinkPending />
            {on && <motion.span layoutId={id} aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] bg-signal" transition={{ type: "spring", stiffness: 480, damping: 40 }} />}
          </Link>
        );
      })}
    </motion.nav>
  );
}
