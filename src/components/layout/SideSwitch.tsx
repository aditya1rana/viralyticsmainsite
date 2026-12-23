"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { useCrossing } from "./crossing";
import { SideLink } from "./SideLink";
import { SIDES, type Side } from "./sides";

/** The side on screen before this one, kept between pages so the thumb knows where to slide from. */
let lastSide: Side | null = null;

const ORDER: Side[] = ["brands", "clippers"];

/**
 * The switch between the two sides of the site. It sits in the same place in both headers, and each
 * side has its own page, so it is two links: they work without script, open in a new tab and can be
 * shared. The thumb slides across from where it was: on a phone as you tap, otherwise as you arrive.
 */
export function SideSwitch({ side }: { side: Side }) {
  const links = useRef<Partial<Record<Side, HTMLAnchorElement | null>>>({});
  const thumb = useRef<HTMLSpanElement>(null);
  const shown = useCrossing()?.to ?? side;

  useLayoutEffect(() => {
    const from = lastSide;
    lastSide = shown;
    if (!from || from === shown || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const was = links.current[from];
    const now = links.current[shown];
    if (!was || !now || !thumb.current) return;
    const slide = { duration: 620, easing: "cubic-bezier(0.3, 1.32, 0.45, 1)", fill: "backwards" } as const;
    thumb.current.animate(
      [
        { transform: `translateX(${was.offsetLeft - now.offsetLeft}px)`, width: `${was.offsetWidth}px` },
        { transform: "none", width: `${now.offsetWidth}px` },
      ],
      slide,
    );
    // Each label changes colour as the thumb passes under it.
    const fade = { duration: 320, easing: "ease-out", fill: "backwards" } as const;
    now.animate([{ color: "var(--mute)" }, { color: "var(--ink)" }], fade);
    was.animate([{ color: "var(--ink)" }, { color: "var(--mute)" }], fade);
  }, [shown]);

  return (
    <nav aria-label="Choose your side" className="side-switch relative isolate flex h-11 items-stretch rounded-full bg-bone/[0.08] text-[0.875rem] font-medium">
      {ORDER.map((s) => {
        const on = s === shown;
        const link = {
          ref: (el: HTMLAnchorElement | null) => {
            links.current[s] = el;
          },
          "aria-label": SIDES[s].label,
          className: `relative flex items-center whitespace-nowrap rounded-full px-3.5 transition-colors duration-300 sm:px-4 ${
            on ? "text-ink" : "text-mute hover:text-bone"
          }`,
          children: (
            <>
              {on && <span ref={thumb} aria-hidden className="side-thumb absolute inset-y-1 left-0 -z-10 w-full rounded-full bg-bone" />}
              <span className="sm:hidden">{SIDES[s].short}</span>
              <span className="hidden sm:inline">{SIDES[s].label}</span>
            </>
          ),
        };
        return s === side ? <Link key={s} href={SIDES[s].href} aria-current="true" {...link} /> : <SideLink key={s} to={s} {...link} />;
      })}
    </nav>
  );
}
