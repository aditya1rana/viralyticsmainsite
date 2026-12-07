import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { PageSkeleton } from "@/components/app/PageSkeleton";
import { getClientViewer } from "@/lib/server/clients";
import { clientSignOutAction } from "@/app/actions/bot";
import { clipperType } from "@/app/clipperFonts";
import { KeepSignedIn } from "@/components/app/KeepSignedIn";

export const metadata: Metadata = { title: { default: "Client reports", template: "%s · Viralytics clients" }, robots: { index: false, follow: false } };
// Per-client pages: they render on request.
export const instant = false;

async function Who() {
  const c = await getClientViewer();
  if (!c) return null;
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-[0.9375rem] text-mute sm:inline">{c.name}</span>
      <form action={clientSignOutAction}>
        <button type="submit" className="h-9 rounded-full border border-line-2 px-4 text-[0.875rem] text-bone hover:border-bone/40">
          Sign out
        </button>
      </form>
    </div>
  );
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${clipperType} vx-app flex min-h-dvh flex-col`}>
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/client" className="flex items-center gap-2.5" aria-label="Viralytics client reports">
            <LogoMark className="h-[22px] w-auto" />
            <span className="display text-[0.98rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
            <span className="label rounded-md border border-line-2 px-1.5 py-0.5 text-mute">Client</span>
          </Link>
          <Suspense fallback={null}>
            <Who />
          </Suspense>
        </div>
      </header>
      <KeepSignedIn />
      <main id="main" className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-20 pt-8 sm:px-6 lg:px-10 lg:pt-12">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </div>
  );
}
