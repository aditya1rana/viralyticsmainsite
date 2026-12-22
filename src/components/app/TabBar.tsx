"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Clapperboard, Compass, House, LayoutGrid, Megaphone, Plus, Users, Wallet, type LucideIcon } from "lucide-react";
import { CountBadge, Pending, useWaiting, waitingFor } from "./NavLinks";

type Tab = { href: string; label: string; icon: LucideIcon; exact?: boolean; main?: boolean };

// The five places people go most, within reach of a thumb. Everything else is in the menu.
const TABS: Record<"app" | "admin", Tab[]> = {
  app: [
    { href: "/app", label: "Home", icon: House, exact: true },
    { href: "/app/discover", label: "Discover", icon: Compass },
    { href: "/app/campaigns", label: "Submit", icon: Plus, main: true },
    { href: "/app/clips", label: "Clips", icon: Clapperboard },
    { href: "/app/payouts", label: "Earnings", icon: Wallet },
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
    { href: "/admin/campaigns", label: "Campaigns", icon: Megaphone },
    { href: "/admin/clips", label: "Clips", icon: Clapperboard },
    { href: "/admin/users", label: "Clippers", icon: Users },
    { href: "/admin/payouts", label: "Payouts", icon: Wallet },
  ],
};

export function TabBar({ menu }: { menu: "app" | "admin" }) {
  const pathname = usePathname();
  const waiting = useWaiting(menu === "admin", pathname);
  return (
    <nav aria-label="Main pages" className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-line-2 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="mx-auto grid h-[62px] max-w-[560px] grid-cols-5">
        {TABS[menu].map((t) => {
          const on = t.exact ? pathname === t.href : pathname === t.href || pathname.startsWith(t.href + "/");
          const Icon = t.icon;
          return (
            <li key={t.href} className="min-w-0">
              <Link href={t.href} aria-current={on ? "page" : undefined} className={`group relative flex h-full flex-col items-center justify-center gap-1 outline-offset-[-3px] transition-colors ${on ? "text-bone" : "text-mute"}`}>
                {on && <motion.span layoutId={`tab-${menu}`} aria-hidden className="absolute inset-x-[26%] -top-px h-[2px] bg-signal" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                {t.main ? (
                  <span className="grid h-8 w-12 place-items-center rounded-full bg-signal text-ink transition-transform duration-200 group-active:scale-90">
                    <Icon className="h-5 w-5" strokeWidth={2.4} aria-hidden />
                  </span>
                ) : (
                  <span className="relative grid h-6 place-items-center transition-transform duration-200 group-active:scale-90">
                    <Icon className={`h-[21px] w-[21px] ${on ? "text-signal" : ""}`} strokeWidth={1.8} aria-hidden />
                    <CountBadge n={waitingFor(t.href, waiting, on)} className="absolute -right-4 -top-1.5" />
                  </span>
                )}
                <span className="max-w-full truncate px-0.5 text-[0.75rem] leading-none max-[359px]:px-0 max-[359px]:text-[0.6875rem] max-[359px]:tracking-tight">{t.label}</span>
                <Pending className="absolute right-[24%] top-2" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
