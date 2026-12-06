"use client";

import { useSyncExternalStore } from "react";

// Lite mode classes are set by LITE_SCRIPT (lib/liteScript.ts) in the root layout.

const noop = () => () => {};
const has = (cls: string) => () => document.documentElement.classList.contains(cls);
const never = () => false;

export function useLite() {
  return useSyncExternalStore(noop, has("lite"), never);
}

export function useSaveData() {
  return useSyncExternalStore(noop, has("save-data"), never);
}

type Connection = { effectiveType?: string; downlink?: number };
/** True when the browser reports a connection slower than good 4G (Chromium only; others count as fast). */
const slowConnection = () => {
  const c = (navigator as Navigator & { connection?: Connection }).connection;
  return !!c && ((c.effectiveType !== undefined && c.effectiveType !== "4g") || (c.downlink !== undefined && c.downlink < 3));
};

export function useSlowConnection() {
  return useSyncExternalStore(noop, slowConnection, never);
}
