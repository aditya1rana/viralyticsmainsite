"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { lastSeen, SEEN_EVENT } from "@/components/app/NewSince";
import {
  House, Compass, Trophy, Megaphone, Clapperboard, Wallet, BadgeCheck, UserRound, BookOpen,
  LayoutGrid, Users, Inbox, Briefcase, UsersRound, LifeBuoy, ScrollText, Tag, Server, Settings2, LogIn, Activity, Mail, Globe, ChartColumn, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };
type NavGroup = { title: string; items: NavItem[] };

// Icons are components, so the menus live on the client side of the boundary.
const MENUS: Record<"app" | "admin", NavGroup[]> = {
  app: [
    {
      title: "General",
      items: [
        { href: "/app", label: "Home", icon: House, exact: true },
        { href: "/app/discover", label: "Discover", icon: Compass },
      ],
    },
    {
      title: "Activity",
      items: [
        { href: "/app/campaigns", label: "My campaigns", icon: Megaphone },
        { href: "/app/clips", label: "My clips", icon: Clapperboard },
        { href: "/app/payouts", label: "Earnings", icon: Wallet },
      ],
    },
    {
      title: "Account",
      items: [
        { href: "/app/accounts", label: "Connected accounts", icon: BadgeCheck },
        { href: "/app/profile", label: "Profile", icon: UserRound },
      ],
    },
    {
      title: "Help",
      items: [
        { href: "/app/guide", label: "Clipper guide", icon: BookOpen },
        { href: "/app/support", label: "Live support", icon: LifeBuoy },
      ],
    },
  ],
  admin: [
    {
      title: "Operate",
      items: [
        { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
        { href: "/admin/campaigns", label: "Campaigns", icon: Megaphone },
        { href: "/admin/clips", label: "Clips", icon: Clapperboard },
        { href: "/admin/applications", label: "Applications", icon: Inbox },
        { href: "/admin/analytics", label: "Clip analytics", icon: ChartColumn },
        { href: "/admin/payouts", label: "Payouts", icon: Wallet },
        { href: "/admin/leaderboard", label: "Leaderboard", icon: Trophy },
      ],
    },
    {
      title: "People",
      items: [
        { href: "/admin/users", label: "Clippers", icon: Users },
        { href: "/admin/website-clippers", label: "Website clippers", icon: Globe },
        { href: "/admin/accounts", label: "Connected accounts", icon: BadgeCheck },
        { href: "/admin/clients", label: "Clients", icon: Briefcase },
      ],
    },
    {
      title: "Website",
      items: [
        { href: "/admin/visitors", label: "Visitors", icon: Activity },
        { href: "/admin/logins", label: "Website logins", icon: LogIn },
        { href: "/admin/inquiries", label: "Inquiries", icon: Mail },
      ],
    },
    {
      title: "Discord",
      items: [
        { href: "/admin/members", label: "Members", icon: UsersRound },
        { href: "/admin/moderation", label: "Tickets and moderation", icon: LifeBuoy },
        { href: "/admin/logs", label: "Activity log", icon: ScrollText },
        { href: "/admin/promos", label: "Promo offers", icon: Tag },
        { href: "/admin/servers", label: "Servers", icon: Server },
        { href: "/admin/settings", label: "Bot settings", icon: Settings2 },
      ],
    },
  ],
};

/** Shows at once that a click registered, while the next page is still loading. */
export function Pending({ className = "ml-auto" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden className={`h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-signal ${className}`} /> : null;
}

type Waiting = { applications: number; clips: number; analytics: number };

/** Admin menu items that show how much is waiting for staff. */
const WAITING: Record<string, keyof Waiting> = { "/admin/applications": "applications", "/admin/clips": "clips", "/admin/analytics": "analytics" };

type Fresh = { accounts: number; logins: number; clippers: number };

/** Admin menu items that count what's new since this browser last opened the page (see SeenNow). */
const FRESH: Record<string, keyof Fresh> = { "/admin/accounts": "accounts", "/admin/logins": "logins", "/admin/website-clippers": "clippers" };
const FRESH_KEYS: (keyof Fresh)[] = ["accounts", "logins", "clippers"];

// One copy of the counts for the sidebar, the phone menu and the tab bar, so the page asks once, not three times.
let counts: (Waiting & Fresh) | null = null;
let asked = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function loadCounts() {
  if (document.visibilityState !== "visible" || Date.now() - asked < 400) return;
  asked = Date.now();
  const seen = new URLSearchParams();
  for (const k of FRESH_KEYS) {
    const at = lastSeen(`admin-${k}`);
    if (at) seen.set(k, String(at));
  }
  fetch(`/api/admin/pending?${seen}`, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Waiting & Fresh>) : null))
    .then((w) => {
      if (!w) return;
      counts = w;
      listeners.forEach((l) => l());
    })
    .catch(() => {});
}

/**
 * What's waiting for staff and what's new, checked when the admin menu loads, on every page change,
 * every 5 minutes while the tab is open, whenever the admin comes back to it and when a page is seen.
 */
export function useWaiting(on: boolean, pathname: string) {
  useEffect(() => {
    if (!on) return;
    loadCounts();
    const timer = setInterval(loadCounts, 300_000);
    // Just after the page has recorded itself as seen, so a check made a moment ago doesn't count.
    const onSeen = () => {
      asked = 0;
      loadCounts();
    };
    document.addEventListener("visibilitychange", loadCounts);
    window.addEventListener(SEEN_EVENT, onSeen);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", loadCounts);
      window.removeEventListener(SEEN_EVENT, onSeen);
    };
  }, [on, pathname]);
  return useSyncExternalStore(
    subscribe,
    () => (on ? counts : null),
    () => null,
  );
}

/** How many things are waiting or new behind a menu item. */
export function waitingFor(href: string, waiting: ReturnType<typeof useWaiting>, on: boolean) {
  if (!waiting) return 0;
  if (WAITING[href]) return waiting[WAITING[href]];
  // A "new" count clears on the page itself: you're looking at what's new.
  return FRESH[href] && !on ? waiting[FRESH[href]] : 0;
}

export function CountBadge({ n, fresh, className = "" }: { n: number; fresh?: boolean; className?: string }) {
  return n > 0 ? (
    <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-signal px-1.5 text-[0.75rem] font-semibold leading-none tabular-nums text-ink ${className}`} aria-label={fresh ? `${n} new` : `${n} waiting`}>
      {n > 99 ? "99+" : n}
    </span>
  ) : null;
}

/** The dashboard menu. `vertical` is the phone menu panel; otherwise it's the desktop sidebar. */
export function NavLinks({ menu, vertical = false }: { menu: "app" | "admin"; vertical?: boolean }) {
  const groups = MENUS[menu];
  const pathname = usePathname();
  const active = (i: NavItem) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/"));
  const waiting = useWaiting(menu === "admin", pathname);
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-6 px-6 pt-4">
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col">
          <p className="pb-1.5 text-[0.8125rem] text-dim">{g.title}</p>
          {g.items.map((i) => {
            const on = active(i);
            const Icon = i.icon;
            return (
              <Link
                key={i.href}
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={`group relative flex shrink-0 items-center gap-3 text-[0.9688rem] transition-colors duration-200 ${vertical ? "h-12" : "h-10"} ${on ? "text-bone" : "text-mute hover:text-bone"}`}
              >
                {/* The mark at the edge slides to the page you open. */}
                {on && <motion.span layoutId={`nav-${menu}${vertical ? "-panel" : ""}`} aria-hidden className="absolute inset-y-2 -left-6 w-[3px] bg-signal" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                <Icon className={`h-[18px] w-[18px] transition-[color,translate] duration-300 ease-[var(--ease-out-expo)] ${on ? "text-signal" : "group-hover:translate-x-0.5"}`} strokeWidth={1.8} aria-hidden />
                <span className="whitespace-nowrap">{i.label}</span>
                <CountBadge n={waitingFor(i.href, waiting, on)} fresh={Boolean(FRESH[i.href])} className="ml-auto" />
                <Pending />
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
