"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Counts page views for the admin's visitor stats. No cookies or storage: the server works out a
 * visitor from the request. The first view of a page load carries where the visitor came from.
 */
export function Track() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (navigator.webdriver || pathname.startsWith("/admin")) return;
    const entry = first.current;
    first.current = false;
    const body = JSON.stringify({
      path: pathname,
      entry,
      ref: entry ? document.referrer : "",
      utm: entry ? new URLSearchParams(location.search).get("utm_source") : null,
    });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/v", blob)) fetch("/api/v", { method: "POST", body, keepalive: true }).catch(() => {});
  }, [pathname]);
  return null;
}
