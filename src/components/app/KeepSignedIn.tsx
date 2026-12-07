"use client";

import { useEffect } from "react";

/**
 * Asks the server to renew the sign-in cookie once per page load, so people who keep using the
 * dashboard are never signed out. The server only reissues a cookie that's a day old.
 */
export function KeepSignedIn() {
  useEffect(() => {
    fetch("/api/auth/renew", { method: "POST", cache: "no-store" }).catch(() => {});
  }, []);
  return null;
}
