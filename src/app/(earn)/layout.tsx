import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscordLive } from "@/components/DiscordLive";
import { EarnHeader } from "@/components/earn/EarnHeader";
import { EarnFooter } from "@/components/earn/EarnFooter";
import { ViewerChip, ViewerChipFallback } from "@/components/earn/ViewerChip";
import { site } from "@/lib/site";
import { clipperType } from "@/app/clipperFonts";

// Clipper pages are canonical on the earn subdomain, not the brand domain.
export const metadata: Metadata = { metadataBase: new URL(site.earnUrl) };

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
