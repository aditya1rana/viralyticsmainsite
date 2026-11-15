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
