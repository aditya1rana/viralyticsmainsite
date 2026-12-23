"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { clipperNav, primaryNav, site, type NavItem } from "@/lib/site";
import { SideLink } from "./SideLink";
import { SIDES, type Side } from "./sides";
import { SideSwitch } from "./SideSwitch";

const EASE = [0.16, 1, 0.3, 1] as const;

const MENU: Record<Side, NavItem[]> = {
  brands: [...primaryNav, { label: "Clippers", href: SIDES.clippers.href }, { label: "Docs", href: "/docs" }, { label: "Contact", href: "/contact" }],
  clippers: [...clipperNav, { label: "Clipper guide", href: "/docs/for-clippers" }],
};

/** The brand side's pages, with a pill that slides to the one you're on. */
function BrandNav() {
  const pathname = usePathname();
  return primaryNav.map((item) => {
    const on = pathname === item.href || pathname.startsWith(item.href + "/");
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={on ? "page" : undefined}
        className={`relative flex h-11 items-center rounded-full px-2 text-[0.9rem] transition-colors 2xl:px-3 ${on ? "text-bone" : "text-mute hover:text-bone"}`}
      >
        {on ? (
          <motion.span
            layoutId="nav-pill"
            className="absolute inset-x-0 inset-y-1 rounded-full bg-bone/[0.07]"
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          />
        ) : null}
        <span className={`relative ${on ? "" : "link-u"}`}>{item.label}</span>
      </Link>
    );
  });
}

/** A row of the phone menu. The one to the clipper side changes sides like the switch does. */
function MenuLink({ item, cross, onClick }: { item: NavItem; cross: boolean; onClick: () => void }) {
  const row = {
    onClick,
    className: "display group flex items-center justify-between border-b border-line py-4 text-[clamp(1.5rem,7vw,2rem)] transition-colors active:text-signal",
    children: (
      <>
        <span className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-1.5 group-active:translate-x-1.5">{item.label}</span>
        <ArrowRight aria-hidden className="h-5 w-5 text-dim transition-colors group-hover:text-signal group-active:text-signal" />
      </>
    ),
  };
  return cross ? <SideLink to="clippers" {...row} /> : <Link href={item.href} {...row} />;
}

/**
 * One header for the whole site. The logo and the switch stay exactly where they are on both sides;
 * the rest changes with the side. `viewer` is the clipper side's sign-in slot, `discord` the live member count.
 */
export function Header({ side, viewer, discord }: { side: Side; viewer?: ReactNode; discord?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const brands = side === "brands";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the menu is open the page behind it neither scrolls nor takes focus. Links close it; so do
  // Escape and the browser's back button.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const behind = document.querySelectorAll("#main, footer");
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    root.style.overflow = "hidden";
    behind.forEach((el) => el.setAttribute("inert", ""));
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", close);
    return () => {
      root.style.overflow = "";
      behind.forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", close);
    };
  }, [open]);

  return (
    <>
      <a
        href="#main"
        className="label fixed left-4 top-3 z-[80] -translate-y-20 rounded-full bg-signal px-4 py-2 text-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <header
        style={{ viewTransitionName: "site-header" }}
        className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500 [.lite_&]:duration-150 ${
          open ? "border-line bg-ink" : scrolled ? "border-line bg-ink/80 backdrop-blur-xl [.lite_&]:bg-ink/95" : "border-transparent"
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1320px] 2xl:max-w-[1490px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 sm:gap-5" onClick={() => setOpen(false)}>
            <Link href={SIDES[side].href} aria-label="Viralytics home" className="group -ml-1 flex h-11 items-center gap-2.5 px-1">
              <LogoMark className="h-[26px] w-auto transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5" />
              <span className="display hidden text-[1.12rem] tracking-[-0.02em] text-bone md:block">VIRALYTICS</span>
            </Link>
            <SideSwitch side={side} />
          </div>

          <div className="flex items-center gap-2">
            <nav aria-label={SIDES[side].label} className="mr-1 hidden items-center xl:flex">
              {brands ? (
                <BrandNav />
              ) : (
                clipperNav.map((n) => (
                  <Link key={n.href} href={n.href} className="group flex h-11 items-center px-3 text-[0.9rem] text-mute transition-colors hover:text-bone">
                    <span className="link-u">{n.label}</span>
                  </Link>
                ))
              )}
            </nav>
            {brands ? (
              <>
                {/* The icon alone where the row is tight, with the word and the live count once there's room. */}
                <div className="hidden min-[1360px]:block [&_a>span]:!hidden 2xl:[&_a>span]:!inline">{discord}</div>
                <Link
                  href="/contact"
                  className="hidden h-11 items-center whitespace-nowrap rounded-full border border-line-2 px-4 text-[0.9rem] text-bone transition-colors hover:border-bone/40 lg:inline-flex"
                >
                  Send an inquiry
                </Link>
                <div className="hidden sm:block">
                  <Button href={site.bookingUrl}>Book a call</Button>
                </div>
              </>
            ) : (
              viewer
            )}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-bone/[0.08] text-bone transition-[background-color,transform] duration-300 hover:bg-bone/15 active:scale-95 xl:hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={open ? "x" : "menu"}
                  initial={{ rotate: -45, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 45, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                >
                  {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="site-menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.45, ease: EASE }}
            className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-ink pt-[68px] xl:hidden"
          >
            <nav aria-label="Menu" className="mx-auto flex min-h-full max-w-[1320px] flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-10">
              {MENU[side].map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 + 0.035 * i, duration: 0.55, ease: EASE }}
                >
                  <MenuLink item={item} cross={brands && item.href === SIDES.clippers.href} onClick={() => setOpen(false)} />
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.5 }}
                className="mt-auto flex flex-col gap-3 pt-8"
                onClick={() => setOpen(false)}
              >
                {brands ? (
                  <>
                    <Button href={site.bookingUrl} size="lg">
                      Book a strategy call
                    </Button>
                    <Button href="/contact" variant="ghost" size="lg" arrow={false}>
                      Send an inquiry
                    </Button>
                    <Button href={site.discordUrl} variant="ghost" size="lg">
                      Join the clipper Discord
                    </Button>
                  </>
                ) : (
                  <>
                    <Button href="/app" size="lg">
                      Start earning
                    </Button>
                    <Button href={site.discordUrl} variant="ghost" size="lg">
                      Join the Discord
                    </Button>
                  </>
                )}
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
