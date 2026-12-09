"use client";

import { useEffect } from "react";

/** How often this browser asks for a renewal. The server only reissues a cookie that's a day old. */
const EVERY_MS = 12 * 3600_000;
const KEY = "vx-renewed-at";

/**
 * Asks the server to renew the sign-in cookie, so people who keep using the dashboard are never
 * signed out. At most once every 12 hours per browser, not on every page load, to keep requests low.
 */
export function KeepSignedIn() {
  useEffect(() => {
    try {
      if (Date.now() - Number(localStorage.getItem(KEY) || 0) < EVERY_MS) return;
      localStorage.setItem(KEY, String(Date.now()));
    } catch {
      /* storage blocked: renew anyway */
    }
    fetch("/api/auth/renew", { method: "POST", cache: "no-store" }).catch(() => {});
  }, []);
  return null;
}
