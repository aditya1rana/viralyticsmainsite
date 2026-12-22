import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { DashMotion } from "@/components/app/DashMotion";
import { PageSkeleton } from "@/components/app/PageSkeleton";
import { getClientViewer } from "@/lib/server/clients";
import { clientSignOutAction } from "@/app/actions/bot";
import { clipperType } from "@/app/clipperFonts";
import { KeepSignedIn } from "@/components/app/KeepSignedIn";

/** Reach the screen's edges, so the bottom bar can keep clear of the phone's home line itself. */
export const viewport: Viewport = { viewportFit: "cover" };

export const metadata: Metadata = { title: { default: "Client reports", template: "%s · Viralytics clients" }, robots: { index: false, follow: false } };
// Per-client pages: they render on request.
export const instant = false;

async function Who() {
  const c = await getClientViewer();
  if (!c) return null;
  return (
    <div className="flex min-w-0 items-center gap-4">
      <span className="hidden min-w-0 truncate text-[0.9375rem] text-mute sm:inline">{c.name}</span>
      <form action={clientSignOutAction}>
        <button type="submit" className="h-11 whitespace-nowrap rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone transition-colors hover:border-bone/40">
          Sign out
        </button>
      </form>
    </div>
  );
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${clipperType} vx-app vx-dash flex min-h-dvh flex-col`}>
      <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/client" className="flex h-11 items-center gap-2.5" aria-label="Viralytics client reports">
            <LogoMark className="h-[22px] w-auto" />
            <span className="display text-[0.98rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
            <span className="ml-1 text-[0.875rem] text-dim">Client</span>
          </Link>
          <Suspense fallback={null}>
            <Who />
          </Suspense>
        </div>
      </header>
      <KeepSignedIn />
      <main id="main" className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-24 pt-8 sm:px-6 lg:px-10 lg:pt-14">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
      <DashMotion />
    </div>
  );
}
