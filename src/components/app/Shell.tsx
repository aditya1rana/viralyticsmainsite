import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { getViewer } from "@/lib/server/auth";
import { Avatar } from "@/components/earn/bits";
import { NavLinks } from "./NavLinks";
import { MobileNav } from "./MobileNav";
import { LinkPending } from "@/components/admin/LinkPending";
import { clipperType } from "@/app/clipperFonts";

/** Who's signed in. Clippers open their profile from here (sign out lives there); admins sign out here. */
async function Who({ menu }: { menu: "app" | "admin" }) {
  const viewer = await getViewer();
  if (!viewer) return null;
  const who = (
    <>
      <Avatar src={viewer.avatarUrl} name={viewer.name} size={34} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.9375rem] text-bone">{viewer.name}</p>
        <p className="label truncate text-dim">@{viewer.username}</p>
      </div>
    </>
  );
  if (menu === "app") {
    return (
      <Link href="/app/profile" className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-1 transition-colors hover:bg-bone/5">
        {who}
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3">
      {who}
      <form action="/api/auth/logout" method="post">
        <button type="submit" className="label rounded-full px-2.5 py-1.5 text-mute transition-colors hover:bg-bone/5 hover:text-bone">
          Sign out
        </button>
      </form>
    </div>
  );
}

/** Sidebar layout shared by the clipper dashboard and the admin dashboard. */
export function Shell({ area, menu, children, extra, topbar }: { area: string; menu: "app" | "admin"; children: React.ReactNode; extra?: React.ReactNode; topbar?: React.ReactNode }) {
  return (
    // Full-width wrapper so the clipper palette (.vx-app) reaches the window edges, not just the centred column.
    <div className={`${clipperType} flex flex-1 flex-col ${menu === "app" ? "vx-app" : ""}`}>
      <div className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col lg:flex-row">
        {/* The sidebar is for wide screens; phones and tablets open the same menu from the top bar. */}
        <aside className="hidden border-line lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[260px] lg:shrink-0 lg:flex-col lg:border-r">
          <div className="flex h-[64px] shrink-0 items-center justify-between gap-3 px-5">
            <Link href="/earn" className="flex items-center gap-2.5" aria-label="Viralytics Earn">
              <LogoMark className="h-[22px] w-auto" />
              <span className="display text-[0.98rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
            </Link>
            <span className="label rounded-md border border-line-2 px-1.5 py-0.5 text-mute">{area}</span>
          </div>
          {/* Only the menu scrolls when it's taller than the window; the logo and account stay put. */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-3 [scrollbar-color:var(--color-line-2)_transparent] [scrollbar-width:thin]">
            <NavLinks menu={menu} />
            <div className="flex-1" />
            {extra && <div className="px-5 pt-4">{extra}</div>}
          </div>
          <div className="shrink-0 border-t border-line px-5 py-4">
            <Suspense fallback={<div className="h-9" />}>
              <Who menu={menu} />
            </Suspense>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          {/* On phones this bar also holds the menu button; the admin area has it on phones only. */}
          <div className={`sticky top-0 z-30 h-[64px] items-center justify-end gap-2 border-b border-line bg-ink/80 px-4 backdrop-blur-xl sm:px-6 lg:px-10 ${topbar ? "flex" : "flex lg:hidden"}`}>
            <MobileNav
              menu={menu}
              area={area}
              who={
                <Suspense fallback={<div className="h-9" />}>
                  <Who menu={menu} />
                </Suspense>
              }
            />
            {topbar}
          </div>
          <main id="main" className="min-w-0 flex-1 px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-9">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-[clamp(2rem,4vw,3rem)]">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-mute">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, action, children, className = "", pad = true }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`rounded-[18px] border border-line bg-panel ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="font-medium text-bone">{title}</h2>
          {action}
        </div>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

// The number is sized from the tile's own width (container units), not the window's, so long values
// like "$5,094.90" fit whether the row holds two tiles or six.
export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="@container min-w-0 rounded-[18px] border border-line bg-panel p-5">
      <p className="label truncate text-mute">{label}</p>
      <p className="display mt-3 whitespace-nowrap text-[clamp(1.25rem,13cqi,2.2rem)] leading-none tabular-nums text-bone" title={value}>
        {value}
      </p>
      {hint && <p className="label mt-2 leading-snug text-dim">{hint}</p>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-[18px] border border-dashed border-line-2 px-6 py-12 text-center">
      <p className="text-lg text-bone">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-mute">{children}</div>}
    </div>
  );
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between text-[0.9375rem]">
      <span className="text-mute">
        Page {page} of {pages}
      </span>
      <span className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} scroll={false} className="inline-flex items-center rounded-full border border-line-2 px-4 py-2 text-bone hover:border-bone/40">
            Previous
            <LinkPending />
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} scroll={false} className="inline-flex items-center rounded-full border border-line-2 px-4 py-2 text-bone hover:border-bone/40">
            Next
            <LinkPending />
          </Link>
        )}
      </span>
    </nav>
  );
}
