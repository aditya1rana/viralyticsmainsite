"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { lastSeen, SEEN_EVENT } from "@/components/app/NewSince";
import {
  House, Compass, Trophy, Megaphone, Clapperboard, Wallet, BadgeCheck, UserRound, BookOpen,
  LayoutGrid, Users, Inbox, Briefcase, UsersRound, LifeBuoy, ScrollText, Tag, Server, Settings2, LogIn, Activity, Mail, Globe, ChartColumn, type LucideIcon,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };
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
function Pending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <>
      <span aria-hidden className="absolute inset-0 rounded-xl bg-bone/[0.04]" />
      <span aria-hidden className="relative ml-auto h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-signal" />
    </>
  ) : null;
}

type Waiting = { applications: number; clips: number; analytics: number };

/** Admin menu items that show how much is waiting for staff. */
const WAITING: Record<string, keyof Waiting> = { "/admin/applications": "applications", "/admin/clips": "clips", "/admin/analytics": "analytics" };

type Fresh = { accounts: number; logins: number; clippers: number };

/** Admin menu items that count what's new since this browser last opened the page (see SeenNow). */
const FRESH: Record<string, keyof Fresh> = { "/admin/accounts": "accounts", "/admin/logins": "logins", "/admin/website-clippers": "clippers" };
const FRESH_KEYS: (keyof Fresh)[] = ["accounts", "logins", "clippers"];

/**
 * What's waiting for staff and what's new, checked when the admin menu loads, on every page change,
 * every 5 minutes while the tab is open, whenever the admin comes back to it and when a page is seen.
 */
function useWaiting(on: boolean, pathname: string) {
  const [waiting, setWaiting] = useState<(Waiting & Fresh) | null>(null);
  useEffect(() => {
    if (!on) return;
    let stopped = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      const seen = new URLSearchParams();
      for (const k of FRESH_KEYS) {
        const at = lastSeen(`admin-${k}`);
        if (at) seen.set(k, String(at));
      }
      fetch(`/api/admin/pending?${seen}`, { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<Waiting & Fresh>) : null))
        .then((w) => {
          if (!stopped && w) setWaiting(w);
        })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 300_000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener(SEEN_EVENT, load);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener(SEEN_EVENT, load);
    };
  }, [on, pathname]);
  return waiting;
}

/** The dashboard menu. `vertical` is the phone menu panel; otherwise it's the desktop sidebar. */
export function NavLinks({ menu, vertical = false }: { menu: "app" | "admin"; vertical?: boolean }) {
  const groups = MENUS[menu];
  const pathname = usePathname();
  const active = (i: NavItem) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/"));
  const waiting = useWaiting(menu === "admin", pathname);
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-5 px-3 pt-3">
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-[0.8rem] text-dim">{g.title}</p>
          {g.items.map((i) => {
            const on = active(i);
            const Icon = i.icon;
            const fresh = FRESH[i.href];
            // A "new" count clears on the page itself: you're looking at what's new.
            const count = !waiting ? 0 : WAITING[i.href] ? waiting[WAITING[i.href]] : fresh && !on ? waiting[fresh] : 0;
            return (
              <Link
                key={i.href}
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={`relative flex h-10 shrink-0 items-center gap-3 rounded-xl px-3 text-[0.9375rem] transition-colors ${on ? "text-bone" : "text-mute hover:text-bone"}`}
              >
                {on && <motion.span layoutId={`nav-${menu}${vertical ? "-panel" : ""}`} className="absolute inset-0 rounded-xl bg-bone/[0.07]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                <Icon className={`relative h-[17px] w-[17px] ${on ? "text-signal" : ""}`} strokeWidth={1.8} aria-hidden />
                <span className="relative whitespace-nowrap">{i.label}</span>
                {count > 0 && (
                  <span className="relative ml-auto rounded-full bg-signal px-2 py-0.5 text-[0.75rem] font-medium leading-none tabular-nums text-ink" aria-label={fresh ? `${count} new` : `${count} waiting`}>
                    {count > 99 ? "99+" : count}
                  </span>
                )}
                <Pending />
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
