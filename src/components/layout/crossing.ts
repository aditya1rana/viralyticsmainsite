import { useSyncExternalStore } from "react";
import { SIDES, type Side } from "./sides";

/**
 * A change of sides on a phone, from the tap until the new page is showing. A phone can't photograph two
 * whole pages and slide them (it freezes, and draws them with holes), so there a curtain does the job:
 * `SideLink` starts a crossing, `SideCurtain` plays it and `SideSwitch` moves its thumb with it.
 */
export type Crossing = { to: Side; go: () => void };

let current: Crossing | null = null;
const watchers = new Set<() => void>();

function set(next: Crossing | null) {
  current = next;
  watchers.forEach((tell) => tell());
}

export const endCrossing = () => set(null);

const watch = (tell: () => void) => {
  watchers.add(tell);
  return () => void watchers.delete(tell);
};

export function useCrossing() {
  return useSyncExternalStore(
    watch,
    () => current,
    () => null,
  );
}

/**
 * Takes over a tap that changes sides wherever pages can't be photographed: phones and tablets, where LITE_SCRIPT
 * rules it out, and older browsers. False: let the link do what it normally does.
 */
export function startCrossing(to: Side, go: () => void) {
  if (current) return true; // Already on the way.
  if (typeof document.startViewTransition === "function" || location.pathname === SIDES[to].href) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) go();
  else set({ to, go });
  return true;
}
