import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { getViewer } from "@/lib/server/auth";
import { Avatar } from "@/components/earn/bits";
import { NavLinks } from "./NavLinks";
import { MobileNav } from "./MobileNav";
import { TabBar } from "./TabBar";
import { DashMotion } from "./DashMotion";
import { Num } from "./Num";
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
      <Link href="/app/profile" className="flex items-center gap-3 py-1 [&_p:first-child]:transition-colors [&:hover_p:first-child]:text-signal">
        {who}
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3">
      {who}
      <form action="/api/auth/logout" method="post">
        <button type="submit" className="h-10 rounded-full px-3 text-[0.875rem] text-mute transition-colors hover:bg-bone/5 hover:text-bone">
          Sign out
        </button>
      </form>
    </div>
  );
}

/** Sidebar layout shared by the clipper dashboard and the admin dashboard. */
export function Shell({ area, menu, children, topbar, more }: { area: string; menu: "app" | "admin"; children: React.ReactNode; topbar?: React.ReactNode; /** Extra links at the foot of the phone menu. */ more?: React.ReactNode }) {
  return (
    // Full-width wrapper so the dashboard palette (.vx-app) reaches the window edges, not just the centred column.
    <div className={`${clipperType} vx-app vx-dash flex flex-1 flex-col`}>
      <div className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col lg:flex-row">
        {/* The sidebar is for wide screens; phones and tablets have the tab bar and the menu in the top bar. */}
        <aside className="hidden border-line lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[248px] lg:shrink-0 lg:flex-col lg:border-r">
          <div className="flex h-[72px] shrink-0 items-center justify-between gap-3 px-6">
            <Link href={menu === "app" ? "/earn" : "/admin"} className="flex h-11 items-center gap-2.5" aria-label={menu === "app" ? "Viralytics Earn" : "Admin overview"}>
              <LogoMark className="h-[22px] w-auto" />
              <span className="display text-[0.98rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
            </Link>
            <span className="text-[0.8125rem] text-dim">{area}</span>
          </div>
          {/* Only the menu scrolls when it's taller than the window; the logo and account stay put. */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-4 [scrollbar-color:var(--color-line-2)_transparent] [scrollbar-width:thin]">
            <NavLinks menu={menu} />
          </div>
          <div className="shrink-0 border-t border-line px-6 py-4">
            <Suspense fallback={<div className="h-9" />}>
              <Who menu={menu} />
            </Suspense>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          {/* On phones this bar also holds the menu button; the admin area has it on phones only. */}
          <div className={`sticky top-0 z-30 h-[64px] items-center justify-end gap-2 border-b border-line bg-ink/85 px-4 backdrop-blur-xl sm:px-6 lg:px-12 ${topbar ? "flex" : "flex lg:hidden"}`}>
            <MobileNav
              menu={menu}
              area={area}
              more={more}
              who={
                <Suspense fallback={<div className="h-9" />}>
                  <Who menu={menu} />
                </Suspense>
              }
            />
            {topbar}
          </div>
          <main id="main" className="min-w-0 flex-1 px-4 pb-[calc(56px+var(--tabbar))] pt-7 sm:px-6 lg:px-12 lg:pb-24 lg:pt-11">
            {children}
          </main>
        </div>
      </div>
      <TabBar menu={menu} />
      <DashMotion />
    </div>
  );
}

/** A page's name, large, with one line under it and the page's main action beside it. */
export function PageTitle({ title, sub, action, back }: { title: string; sub?: React.ReactNode; action?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="mb-9 lg:mb-11">
      {back && <BackLink {...back} />}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-full">
          <h1 className="display break-words text-[clamp(2.3rem,5vw,3.6rem)]">
            <span className="dtitle">
              <span>{title}</span>
            </span>
          </h1>
          {sub && <div className="dm-rise mt-3 max-w-[60ch] text-pretty text-[1.0313rem] leading-relaxed text-mute [--i:3]">{sub}</div>}
        </div>
        {action && <div className="dm-rise flex flex-wrap items-center gap-2 [--i:4]">{action}</div>}
      </div>
    </header>
  );
}

/** The way back to a list from one of its items. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="group -ml-1 mb-3 inline-flex h-11 items-center gap-2 pr-3 text-[0.9375rem] text-mute transition-colors hover:text-bone">
      <ArrowLeft className="h-4 w-4 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-x-1" aria-hidden /> {label}
    </Link>
  );
}

/** One part of a page: a name on a hairline that draws in, and what it holds, with no box around it. */
export function Panel({ title, action, hint, children, className = "", id }: { title?: string; action?: React.ReactNode; /** One short line under the title. */ hint?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section data-dm id={id} className={`drule min-w-0 pt-5 ${className}`}>
      {title && (
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <div className="min-w-0">
            <h2 className="wide text-[1.25rem] font-semibold leading-snug text-bone">{title}</h2>
            {hint && <p className="mt-1 text-[0.9375rem] text-mute">{hint}</p>}
          </div>
          {action && <div className="shrink-0 text-[0.9375rem] text-mute [&_a]:hit [&_a:hover]:text-bone">{action}</div>}
        </div>
      )}
      <div className="dm-rise [--i:1]">{children}</div>
    </section>
  );
}

/** A named part of a long page: its name large, a line saying what's in it and a link beside it, then its panels. */
export function Group({ title, sub, action, id, className = "mt-20", children }: { title: string; sub?: React.ReactNode; action?: React.ReactNode; id?: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-label={title} className={`min-w-0 ${className}`}>
      <div data-dm className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="min-w-0">
          <h2 className="display dm-rise text-[clamp(1.75rem,3.4vw,2.5rem)] text-bone">{title}</h2>
          {sub && <p className="dm-rise mt-2.5 max-w-[64ch] text-pretty leading-relaxed text-mute [--i:1]">{sub}</p>}
        </div>
        {action && <div className="dm-rise shrink-0 text-[0.9375rem] text-mute [--i:2] [&_a]:hit [&_a:hover]:text-bone">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/** A quiet line under a list or chart: what it counts, or how to read it. */
export function Note({ children, className = "mt-5" }: { children: React.ReactNode; className?: string }) {
  return <p className={`max-w-[75ch] text-pretty text-[0.9375rem] leading-relaxed text-mute ${className}`}>{children}</p>;
}

/** Figures side by side, each on its own hairline. Children are `Stat`s. */
export function Stats({ children, className = "grid-cols-2 md:grid-cols-3" }: { children: React.ReactNode; className?: string }) {
  return (
    <div data-dm className={`dm-list grid gap-x-5 gap-y-8 sm:gap-x-8 ${className}`}>
      {children}
    </div>
  );
}

// The number is sized from its column's own width (container units) and its own length, so "$5,094.90" and
// "12" both fill their place whether the row holds two figures or six.
export function Stat({ label, value, hint, href }: { label: string; value: string; hint?: React.ReactNode; href?: string }) {
  const words = !/\d/.test(value);
  const body = (
    <>
      <span className="block text-[0.9375rem] leading-snug text-mute">{label}</span>
      <span
        className="display mt-2.5 block whitespace-nowrap text-bone"
        style={{ fontSize: words ? "clamp(1.15rem, 11cqi, 1.6rem)" : `clamp(1.35rem, ${Math.round(150 / Math.max(3, value.length))}cqi, 2.75rem)`, lineHeight: 1 }}
      >
        <Num value={value} />
      </span>
      {hint && <span className="mt-2.5 block text-[0.875rem] leading-snug text-dim">{hint}</span>}
    </>
  );
  // The hairline is on the inner element: a size container can't draw outside itself.
  return (
    <div className="@container min-w-0">
      {href ? (
        <Link href={href} className="drule block pt-4">
          {body}
        </Link>
      ) : (
        <div className="drule pt-4">{body}</div>
      )}
    </div>
  );
}

/** Nothing to show yet: said plainly, with a light running along the line where things will be. */
export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div data-dm className="dm-rise py-3">
      <span aria-hidden className="flow-x block w-full" />
      <p className="wide mt-7 text-[1.35rem] font-semibold leading-snug text-bone">{title}</p>
      {children && <div className="mt-2 max-w-[52ch] leading-relaxed text-mute">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const PAGE_LINK = "inline-flex h-11 items-center gap-2 rounded-full border border-line-2 px-5 text-bone transition-colors hover:border-bone/40";

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-8 text-[0.9375rem]">
      <div className="h-[2px] bg-line" aria-hidden>
        <div className="h-full bg-signal transition-[width,margin] duration-700 ease-[var(--ease-out-expo)]" style={{ width: `${100 / pages}%`, marginLeft: `${((page - 1) / pages) * 100}%` }} />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="tabular-nums text-mute">
          Page {page} of {pages}
        </span>
        <span className="flex gap-2">
          {page > 1 && (
            <Link href={href(page - 1)} className={PAGE_LINK}>
              Previous
              <LinkPending />
            </Link>
          )}
          {page < pages && (
            <Link href={href(page + 1)} className={PAGE_LINK}>
              Next
              <LinkPending />
            </Link>
          )}
        </span>
      </div>
    </nav>
  );
}

export { Table } from "./Table";
