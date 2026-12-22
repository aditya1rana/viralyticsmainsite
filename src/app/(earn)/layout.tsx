import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { SidePage } from "@/components/layout/SidePage";
import { Pointer } from "@/components/ui/Pointer";
import { EarnFooter } from "@/components/earn/EarnFooter";
import { ViewerChip, ViewerChipFallback } from "@/components/earn/ViewerChip";
import { site } from "@/lib/site";
import { clipperType } from "@/app/clipperFonts";

const share = {
  title: "Viralytics Earn — get paid for clipping",
  description: "Post clips on your own Instagram, TikTok and YouTube pages and get paid for the views they get.",
};

// Links shared from the clipper side preview the clipper side, not the brand side's title and card.
export const metadata: Metadata = {
  openGraph: { type: "website", siteName: site.name, url: "/earn", locale: "en_US", ...share },
  twitter: { card: "summary_large_image", ...share },
};

export default function EarnLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Outside the clipper type below, so the header is the same one on both sides. */}
      <Header
        side="clippers"
        viewer={
          <Suspense fallback={<ViewerChipFallback />}>
            <ViewerChip />
          </Suspense>
        }
      />
      <SidePage side="clippers">
        <div className={`${clipperType} flex flex-1 flex-col`}>
          <main id="main" className="flex-1 pt-[68px]">
            {children}
          </main>
          <EarnFooter />
        </div>
      </SidePage>
      <Pointer />
    </>
  );
}
