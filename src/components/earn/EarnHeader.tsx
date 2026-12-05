"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";

const NAV = [
  { href: "/earn#campaigns", label: "Campaigns" },
  { href: "/earn#leaderboard", label: "Leaderboard" },
  { href: "/earn#how", label: "How it works" },
];

export function EarnHeader({ discord, viewer }: { discord: ReactNode; viewer: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-[background,border-color] duration-300 ${
        scrolled ? "border-line bg-ink/80 backdrop-blur-xl" : "border-transparent bg-ink"
      }`}
    >
      <a href="#main" className="label fixed left-4 top-3 z-[80] -translate-y-20 rounded-full bg-signal px-4 py-2 text-ink focus:translate-y-0">
        Skip to content
      </a>
      <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-8">
          <Link href="/earn" aria-label="Viralytics Earn" className="group flex items-center gap-2.5">
            <LogoMark className="h-[24px] w-auto transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5" />
            <span className="display text-[1.05rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
            <span className="rounded-md bg-signal px-1.5 py-0.5 text-[0.72rem] font-semibold text-ink">Earn</span>
          </Link>
          <nav aria-label="Clipper" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-full px-3.5 py-2 text-[0.9rem] text-mute transition-colors hover:text-bone">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:block">{discord}</span>
          {viewer}
        </div>
      </div>
    </header>
  );
}
