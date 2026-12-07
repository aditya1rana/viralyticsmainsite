"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Counts page views for the admin's visitor stats. Nothing is stored in the browser: the server works
 * out a visitor from the request. The first view of a page load carries where the visitor came from;
 * each page reports how long it was in view and how far down it was scrolled when the visitor leaves
 * it, and clicks on links out of the site are counted.
 */

const randomId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;

// One id per page load in this tab, held in memory only, so a visit's pages group together.
let visitId: string | null = null;
const visit = () => (visitId ??= randomId());
let entrySent = false;

function send(body: Record<string, unknown>) {
  const json = JSON.stringify(body);
  if (!navigator.sendBeacon?.("/api/v", new Blob([json], { type: "application/json" }))) {
    fetch("/api/v", { method: "POST", body: json, keepalive: true }).catch(() => {});
  }
}

const skip = (path: string) => navigator.webdriver || path.startsWith("/admin");

/** Where a clicked link goes, when it leaves the site: "discord.gg/abc", "Email link", or a data-track label. */
function linkTarget(el: Element): string | null {
  const label = el.getAttribute("data-track");
  if (label) return label;
  if (!(el instanceof HTMLAnchorElement)) return null;
  let url: URL;
  try {
    url = new URL(el.href, location.href);
  } catch {
    return null;
  }
  if (url.protocol === "mailto:") return "Email link";
  if (url.protocol === "tel:") return "Phone link";
  if (!/^https?:$/.test(url.protocol) || url.host === location.host) return null;
  return `${url.hostname.replace(/^www\./, "")}${url.pathname}`.replace(/\/$/, "");
}

export function Track() {
  const pathname = usePathname();

  useEffect(() => {
    if (skip(pathname)) return;
    const id = randomId();
    const entry = !entrySent;
    entrySent = true;
    const params = new URLSearchParams(location.search);
    send({
      t: "view",
      id,
      visit: visit(),
      path: pathname,
      entry,
      ref: entry ? document.referrer : "",
      utm: entry ? params.get("utm_source") : null,
      medium: entry ? params.get("utm_medium") : null,
      campaign: entry ? params.get("utm_campaign") : null,
      lang: navigator.language,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screen: `${screen.width}x${screen.height}`,
    });

    // Time counts only while the page is on screen; scroll is the furthest point of the page seen.
    let inView = 0;
    let shownAt: number | null = document.visibilityState === "visible" ? performance.now() : null;
    let seen = 0;
    const measure = () => {
      const height = document.documentElement.scrollHeight;
      const pct = height > 0 ? Math.round(Math.min(1, (scrollY + innerHeight) / height) * 100) : 100;
      if (pct > seen) seen = pct;
    };
    const report = () => {
      const ms = inView + (shownAt === null ? 0 : performance.now() - shownAt);
      send({ t: "leave", id, seconds: Math.round(ms / 1000), scroll: seen });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (shownAt !== null) inView += performance.now() - shownAt;
        shownAt = null;
        report();
      } else {
        shownAt = performance.now();
      }
    };
    measure();
    addEventListener("scroll", measure, { passive: true });
    // Some browsers skip the visibility change when a tab closes; pagehide still fires then.
    addEventListener("pagehide", report);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      removeEventListener("scroll", measure);
      removeEventListener("pagehide", report);
      document.removeEventListener("visibilitychange", onVisibility);
      report();
    };
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (skip(location.pathname)) return;
      const el = e.target instanceof Element ? e.target.closest("a[href], [data-track]") : null;
      const target = el && linkTarget(el);
      if (target) send({ t: "click", visit: visit(), path: location.pathname, target });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
