"use client";

import { useSyncExternalStore } from "react";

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
