"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { NavLinks } from "./NavLinks";

/**
 * The dashboard menu on phones and tablets: a menu button that opens every page in a panel from the
 * left, instead of a strip of links to scroll sideways. Closes on a page change, Escape or a tap outside.
 */
export function MobileNav({ menu, area, who }: { menu: "app" | "admin"; area: string; who: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = useRef<HTMLButtonElement>(null);
  const [shownFor, setShownFor] = useState(pathname);

  // A page change closes the menu (the link was tapped). Adjusted during render, not in an effect.
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = scroll;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // The panel goes straight into <body>: the top bar's backdrop blur would otherwise trap a fixed panel
  // inside its own 64px. Portals need the browser, so it mounts after hydration.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open the menu"
        aria-expanded={open}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line-2 text-bone transition-colors hover:border-bone/40 lg:hidden"
      >
        <Menu className="h-[18px] w-[18px]" aria-hidden />
      </button>
      <Link href={menu === "app" ? "/app" : "/admin"} className="mr-auto flex items-center gap-2 lg:hidden" aria-label="Viralytics home">
        <LogoMark className="h-[20px] w-auto" />
        <span className="display hidden text-[0.95rem] tracking-[-0.02em] text-bone min-[420px]:inline">VIRALYTICS</span>
      </Link>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className="fixed inset-x-0 top-0 z-50 h-dvh lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
                <motion.button
                  type="button"
                  aria-label="Close the menu"
                  tabIndex={-1}
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                />
                <motion.aside
                  className="vx-app absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col border-r border-line bg-ink shadow-2xl"
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%" }}
                  transition={{ type: "spring", stiffness: 420, damping: 40 }}
                >
                  <div className="flex h-[64px] shrink-0 items-center justify-between gap-3 border-b border-line px-4">
                    <span className="flex items-center gap-2.5">
                      <LogoMark className="h-[22px] w-auto" />
                      <span className="display text-[0.98rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
                      <span className="label rounded-md border border-line-2 px-1.5 py-0.5 text-mute">{area}</span>
                    </span>
                    <button ref={close} type="button" onClick={() => setOpen(false)} aria-label="Close the menu" className="grid h-9 w-9 place-items-center rounded-full text-mute hover:bg-bone/5 hover:text-bone">
                      <X className="h-[18px] w-[18px]" aria-hidden />
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4 [scrollbar-width:thin]">
                    <NavLinks menu={menu} vertical />
                  </div>
                  <div className="shrink-0 border-t border-line px-4 py-3">{who}</div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
