"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  LayoutGrid, Megaphone, BadgeCheck, Clapperboard, Wallet, Users, Inbox, Compass, type LucideIcon,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

// Icons are components, so the menus live on the client side of the boundary.
const MENUS: Record<"app" | "admin", NavItem[]> = {
  app: [
    { href: "/app", label: "Overview", icon: LayoutGrid, exact: true },
    { href: "/app/campaigns", label: "My campaigns", icon: Megaphone },
    { href: "/app/clips", label: "My clips", icon: Clapperboard },
    { href: "/app/accounts", label: "Accounts", icon: BadgeCheck },
    { href: "/app/payouts", label: "Payouts", icon: Wallet },
    { href: "/earn", label: "Browse campaigns", icon: Compass, exact: true },
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
    { href: "/admin/campaigns", label: "Campaigns", icon: Megaphone },
    { href: "/admin/clips", label: "Clips", icon: Clapperboard },
    { href: "/admin/applications", label: "Applications", icon: Inbox },
    { href: "/admin/clippers", label: "Clippers", icon: Users },
    { href: "/admin/accounts", label: "Accounts", icon: BadgeCheck },
    { href: "/admin/payouts", label: "Payouts", icon: Wallet },
  ],
};

export function NavLinks({ menu }: { menu: "app" | "admin" }) {
  const items = MENUS[menu];
  const pathname = usePathname();
  const active = (i: NavItem) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/"));
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:px-3 lg:pb-0 lg:pt-2">
      {items.map((i) => {
        const on = active(i);
        const Icon = i.icon;
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={`relative flex h-10 shrink-0 items-center gap-3 rounded-xl px-3 text-[0.9375rem] transition-colors ${on ? "text-bone" : "text-mute hover:text-bone"}`}
          >
            {on && <motion.span layoutId={`nav-${items[0].href}`} className="absolute inset-0 rounded-xl bg-bone/[0.07]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
            <Icon className={`relative h-[17px] w-[17px] ${on ? "text-signal" : ""}`} strokeWidth={1.8} aria-hidden />
            <span className="relative">{i.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
