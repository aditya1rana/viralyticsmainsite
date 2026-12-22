import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/app/Shell";
import { PageSkeleton } from "@/components/app/PageSkeleton";
import { KeepSignedIn } from "@/components/app/KeepSignedIn";
import { AppMenuMore, AppTopbar } from "@/components/app/AppTopbar";

// Every dashboard page reads the sign-in cookie, so it renders per request.
export const instant = false;

/** Reach the screen's edges, so the bottom bar can keep clear of the phone's home line itself. */
export const viewport: Viewport = { viewportFit: "cover" };

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Viralytics Earn" },
  robots: { index: false },
  manifest: "/app.webmanifest",
  appleWebApp: { capable: true, title: "Viralytics", statusBarStyle: "black-translucent" },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell area="Clipper" menu="app" topbar={<AppTopbar />} more={<AppMenuMore />}>
      <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      <KeepSignedIn />
    </Shell>
  );
}
