import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DiscordLive } from "@/components/DiscordLive";
import { Pointer } from "@/components/ui/Pointer";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header discord={<DiscordLive />} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <Pointer />
    </>
  );
}
