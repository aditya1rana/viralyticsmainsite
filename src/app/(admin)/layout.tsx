import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/app/Shell";
import { PageSkeleton } from "@/components/app/PageSkeleton";
import { KeepSignedIn } from "@/components/app/KeepSignedIn";
import { requireAdmin } from "@/lib/server/auth";

// Every admin page reads the sign-in cookie, so it renders per request.
export const instant = false;

/** Reach the screen's edges, so the bottom bar can keep clear of the phone's home line itself. */
export const viewport: Viewport = { viewportFit: "cover" };

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Viralytics admin" }, robots: { index: false, follow: false } };

/** Nothing of the admin area, menu included, renders until the admin check passes. */
async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Gate>
        <Shell area="Admin" menu="admin">
          <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
          <KeepSignedIn />
        </Shell>
      </Gate>
    </Suspense>
  );
}
