import { Suspense } from "react";
import { DiscordLive } from "@/components/DiscordLive";
import { EarnHeader } from "@/components/earn/EarnHeader";
import { EarnFooter } from "@/components/earn/EarnFooter";
import { ViewerChip, ViewerChipFallback } from "@/components/earn/ViewerChip";

export default function EarnLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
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
    </>
  );
}
