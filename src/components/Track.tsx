"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Counts page views for the admin's visitor stats. Nothing is stored in the browser: the server works
 * out a visitor from the request. Each page is reported once, when the visitor leaves it, with how
 * long it was on screen and how far down it was scrolled; the first page of a load also carries where
 * the visitor came from. Clicks on links out of the site are counted.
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
    const view = {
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
    };

    // One message per page, sent when the page is left (hidden, closed or navigated away from), with
    // the time it was on screen and the furthest point scrolled. One request per view keeps the
    // site inside the hosting plan's free requests.
    let sent = false;
    const shownAt = performance.now();
    let seen = 0;
    // Reading the page's height makes the browser finish its layout, so not on every scroll step.
    let due = 0;
    const onScroll = () => {
      due ||= window.setTimeout(measure, 250);
    };
    const measure = () => {
      due = 0;
      const height = document.documentElement.scrollHeight;
      const pct = height > 0 ? Math.round(Math.min(1, (scrollY + innerHeight) / height) * 100) : 100;
      if (pct > seen) seen = pct;
    };
    const report = () => {
      if (sent) return;
      sent = true;
      send({ ...view, seconds: Math.round((performance.now() - shownAt) / 1000), scroll: seen });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") report();
    };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    // Some browsers skip the visibility change when a tab closes; pagehide still fires then.
    addEventListener("pagehide", report);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      removeEventListener("scroll", onScroll);
      clearTimeout(due);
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
