import { DiscordLive } from "@/components/DiscordLive";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SidePage } from "@/components/layout/SidePage";
import { Pointer } from "@/components/ui/Pointer";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header side="brands" discord={<DiscordLive />} />
      <SidePage side="brands">
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </SidePage>
      <Pointer />
    </>
  );
}
