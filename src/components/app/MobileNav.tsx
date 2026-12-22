"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { clipperType } from "@/app/clipperFonts";
import { NavLinks } from "./NavLinks";
import { useFocusTrap } from "./focus";

/**
 * The dashboard menu on phones and tablets: a menu button that opens every page in a panel from the left.
 * Closes on a page change, Escape, a tap outside or a swipe back to the left.
 */
export function MobileNav({ menu, area, who, more }: { menu: "app" | "admin"; area: string; who: React.ReactNode; more?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const [shownFor, setShownFor] = useState(pathname);

  // A page change closes the menu (the link was tapped). Adjusted during render, not in an effect.
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  useFocusTrap(panel, open, () => setOpen(false));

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
        aria-haspopup="dialog"
        className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-bone transition-colors hover:bg-bone/5 lg:hidden"
      >
        <Menu className="h-[21px] w-[21px]" aria-hidden />
      </button>
      <Link href={menu === "app" ? "/app" : "/admin"} className="mr-auto flex h-11 items-center gap-2 lg:hidden" aria-label="Viralytics home">
        <LogoMark className="h-[20px] w-auto" />
        <span className="display hidden text-[0.95rem] tracking-[-0.02em] text-bone min-[420px]:inline">VIRALYTICS</span>
      </Link>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div ref={panel} className={`${clipperType} vx-dash fixed inset-x-0 top-0 z-50 h-dvh lg:hidden`} role="dialog" aria-modal="true" aria-label="Menu">
                <motion.button
                  type="button"
                  aria-label="Close the menu"
                  tabIndex={-1}
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                />
                <motion.aside
                  className="vx-app absolute inset-y-0 left-0 flex w-[min(320px,86vw)] touch-pan-y flex-col border-r border-line bg-ink"
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%" }}
                  transition={{ type: "spring", stiffness: 420, damping: 40 }}
                  drag="x"
                  dragDirectionLock
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={{ left: 0.9, right: 0 }}
                  onDragEnd={(_, i) => (i.offset.x < -70 || i.velocity.x < -350) && setOpen(false)}
                >
                  <div className="flex h-[64px] shrink-0 items-center justify-between gap-3 border-b border-line pl-6 pr-3">
                    <span className="flex items-center gap-2.5">
                      <LogoMark className="h-[22px] w-auto" />
                      <span className="display text-[0.98rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
                      <span className="text-[0.8125rem] text-dim">{area}</span>
                    </span>
                    <button data-autofocus type="button" onClick={() => setOpen(false)} aria-label="Close the menu" className="grid h-11 w-11 place-items-center rounded-full text-mute hover:bg-bone/5 hover:text-bone">
                      <X className="h-5 w-5" aria-hidden />
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6 [scrollbar-width:thin]">
                    <NavLinks menu={menu} vertical />
                    {more && <div className="mt-6 flex flex-col px-6">{more}</div>}
                  </div>
                  <div className="shrink-0 border-t border-line px-6 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">{who}</div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
