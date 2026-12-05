import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/app/Shell";
import { AppTopbar } from "@/components/app/AppTopbar";

// Every dashboard page reads the sign-in cookie, so it renders per request.
export const instant = false;

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Viralytics Earn" }, robots: { index: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell area="Clipper" menu="app" topbar={<AppTopbar />}>
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-[18px] bg-panel/50" />}>{children}</Suspense>
    </Shell>
  );
}
