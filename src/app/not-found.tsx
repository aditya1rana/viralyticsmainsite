import { site } from "@/lib/site";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DiscordLive } from "@/components/DiscordLive";
import { NotFoundContent } from "@/components/NotFoundContent";

// Addresses no route matches: only the root layout is around this, so it brings the brand header and
// footer. Pages inside a section use that section's own not-found, framed by the section's layout.
export default function NotFound() {
  return (
    <>
      <Header discord={<DiscordLive />} />
      <main id="main" className="flex-1 pt-[68px]">
        <NotFoundContent
          primary={{ href: "/", label: "Back to home" }}
      secondary={{ href: site.bookingUrl, label: "Book a strategy call", external: true }}
      links={[
        { href: "/services", label: "services" },
        { href: "/campaigns", label: "campaigns" },
        { href: "/docs", label: "docs" },
      ]}
        />
      </main>
      <Footer />
    </>
  );
}
