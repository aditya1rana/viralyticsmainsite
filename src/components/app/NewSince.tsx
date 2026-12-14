"use client";

import { useEffect, useSyncExternalStore } from "react";

// When this browser last opened each page, read once per page load. The stored time moves to "now"
// as soon as it's read, so the markers show what changed between the previous visit and this one.
const previous = new Map<string, number | null>();
const noop = () => () => {};

function previousVisit(key: string) {
  if (!previous.has(key)) {
    const storageKey = `vx_seen_${key}`;
    let at: number | null = null;
    try {
      at = Number(localStorage.getItem(storageKey)) || null;
      localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      // Storage blocked: no markers.
    }
    previous.set(key, at);
  }
  return previous.get(key) ?? null;
}

/** The time this browser last opened the page called `key`, or null on a first visit or on the server. */
export function useLastVisit(key: string | undefined) {
  return useSyncExternalStore(
    noop,
    () => (key ? previousVisit(key) : null),
    () => null,
  );
}

/** A small "New" pill, shown when `at` is after this browser's previous visit to the page `seenKey`. */
export function NewSince({ seenKey, at, label = "New" }: { seenKey: string; at: Date | string | null | undefined; label?: string }) {
  const last = useLastVisit(seenKey);
  if (!last || !at || +new Date(at) <= last) return null;
  return <span className="rounded-full bg-signal px-2 py-0.5 text-[0.75rem] font-semibold text-ink">{label}</span>;
}

// ── Admin pages: new since the last time the page was opened ─────────────────────────────────────────
// Unlike the markers above (fixed for the whole page load), these move on every time the page opens,
// including client navigations, so the admin menu's "new" counts clear as soon as the page is seen.

/** Sent when an admin page is marked seen, so the admin menu recounts. */
export const SEEN_EVENT = "vx:seen";
const DAY = 86_400_000;
const opened = new Map<string, number>();
const openListeners = new Set<() => void>();
const subscribeOpened = (l: () => void) => {
  openListeners.add(l);
  return () => openListeners.delete(l);
};

/** When this browser last opened the admin page `key`, or null if never. */
export function lastSeen(key: string): number | null {
  try {
    return Number(localStorage.getItem(`vx_seen_${key}`)) || null;
  } catch {
    return null;
  }
}

/** Put on an admin page: records that it was opened now, keeping the previous time for its markers. */
export function SeenNow({ seenKey }: { seenKey: string }) {
  useEffect(() => {
    const before = lastSeen(seenKey);
    // React runs effects twice in development; the second run must not erase the previous visit.
    if (opened.has(seenKey) && before && Date.now() - before < 2000) return;
    // Never opened in this browser: treat the last day as new, the same as the menu does.
    opened.set(seenKey, before ?? Date.now() - DAY);
    try {
      localStorage.setItem(`vx_seen_${seenKey}`, String(Date.now()));
    } catch {
      // Storage blocked: markers still show for this visit.
    }
    openListeners.forEach((l) => l());
    window.dispatchEvent(new Event(SEEN_EVENT));
  }, [seenKey]);
  return null;
}

type When = Date | string | null | undefined;
const after = (at: When, last: number) => Boolean(at) && +new Date(at!) > last;

/**
 * A pill on an admin page row when `at` is after the previous time the page was opened. With
 * `firstAt`, a row whose first time is also new gets `firstLabel` instead (a first sign-in, say).
 */
export function NewMark({ seenKey, at, label = "New", firstAt, firstLabel = "New" }: { seenKey: string; at: When; label?: string; firstAt?: When; firstLabel?: string }) {
  const last = useSyncExternalStore(
    subscribeOpened,
    () => opened.get(seenKey) ?? null,
    () => null,
  );
  if (!last || !after(at, last)) return null;
  const text = firstAt !== undefined && after(firstAt, last) ? firstLabel : label;
  return <span className="whitespace-nowrap rounded-full bg-signal px-2 py-0.5 text-[0.75rem] font-semibold text-ink">{text}</span>;
}
