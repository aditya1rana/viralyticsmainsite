"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { endCrossing, useCrossing } from "./crossing";
import { SIDES } from "./sides";

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

/** The new page has been drawn, with the pictures on its first screen (or it has had half a second to). */
async function drawn() {
  const late = [...document.querySelectorAll<HTMLImageElement>("#main img")].filter((img) => {
    if (img.complete) return false;
    const { top, left, right } = img.getBoundingClientRect();
    return top < innerHeight && left < innerWidth && right > 0;
  });
  await Promise.race([Promise.all(late.map((img) => img.decode().catch(() => {}))), wait(500)]);
  await frame();
  await frame();
}

/**
 * Changing sides on a phone: a panel sweeps across the moment you tap, the page changes behind it, and it
 * sweeps off the far side. Only the panel moves, so it stays smooth however heavy the two pages are. It
 * lives in the root layout because the rest of the page is replaced on the way. The header stays on top.
 */
export function SideCurtain() {
  const crossing = useCrossing();
  const path = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const landed = useRef<(() => void) | null>(null);

  useEffect(() => {
    landed.current?.();
  }, [path]);

  useEffect(() => {
    const el = panel.current;
    if (!crossing || !el) return;
    let stopped = false;
    const side = crossing.to === "clippers" ? 100 : -100;
    const sweep = (from: number, to: number, duration: number, easing: string) =>
      el.animate([{ transform: `translate3d(${from}%, 0, 0)` }, { transform: `translate3d(${to}%, 0, 0)` }], { duration, easing, fill: "both" }).finished;

    (async () => {
      await sweep(side, 0, 300, "cubic-bezier(0.3, 0.1, 0.1, 1)");
      if (stopped) return;
      const arrived = new Promise<void>((done) => (landed.current = done));
      crossing.go();
      // On a dead connection the page never comes: don't leave the curtain down.
      await Promise.race([arrived, wait(8000)]);
      await drawn();
      if (stopped) return;
      await sweep(0, -side, 420, "cubic-bezier(0.6, 0, 0.1, 1)");
      if (!stopped) endCrossing();
    })().catch(() => {
      if (!stopped) endCrossing();
    });

    return () => {
      stopped = true;
      landed.current = null;
      el.getAnimations().forEach((a) => a.cancel());
    };
  }, [crossing]);

  if (!crossing) return null;
  return (
    <div aria-hidden className="side-curtain fixed inset-x-0 top-0 z-[45] h-lvh touch-none overflow-hidden">
      <div
        ref={panel}
        style={{ transform: `translate3d(${crossing.to === "clippers" ? 100 : -100}%, 0, 0)` }}
        className="flex h-full items-center justify-center border-x-[10px] border-signal bg-ink will-change-transform"
      >
        <span className="relative px-6">
          <span className="display block text-center text-[clamp(2.2rem,11vw,4.5rem)]">{SIDES[crossing.to].label}</span>
          <span className="curtain-line absolute left-1/2 top-full mt-7 h-[3px] w-24 -translate-x-1/2 overflow-hidden rounded-full bg-bone/10">
            <span className="block h-full w-2/5 rounded-full bg-signal" />
          </span>
        </span>
      </div>
    </div>
  );
}
