import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscordLive } from "@/components/DiscordLive";
import { EarnHeader } from "@/components/earn/EarnHeader";
import { EarnFooter } from "@/components/earn/EarnFooter";
import { ViewerChip, ViewerChipFallback } from "@/components/earn/ViewerChip";
import { site } from "@/lib/site";
import { clipperType } from "@/app/clipperFonts";

const share = {
  title: "Viralytics Earn — get paid for clipping",
  description: "Post clips on your own Instagram, TikTok and YouTube pages and get paid for the views they get.",
};

// Clipper pages are canonical on the main domain, and links shared from it preview the clipper side,
// not the brand site's title and card.
export const metadata: Metadata = {
  metadataBase: new URL(site.earnUrl),
  openGraph: { type: "website", siteName: site.name, url: "/", locale: "en_US", ...share },
  twitter: { card: "summary_large_image", ...share },
};

export default function EarnLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${clipperType} flex flex-1 flex-col`}>
      <EarnHeader
        discord={<DiscordLive />}
        viewer={
          <Suspense fallback={<ViewerChipFallback />}>
            <ViewerChip />
          </Suspense>
        }
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <EarnFooter />
    </div>
  );
}
