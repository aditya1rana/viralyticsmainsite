import { site } from "@/lib/site";
import { NotFoundContent } from "@/components/NotFoundContent";

// A brand page that doesn't exist (a removed case study or doc). The brand layout supplies the header.
export default function SiteNotFound() {
  return (
    <div className="pt-[68px]">
      <NotFoundContent
        primary={{ href: "/", label: "Back to home" }}
      secondary={{ href: site.bookingUrl, label: "Book a strategy call", external: true }}
      links={[
        { href: "/services", label: "services" },
        { href: "/campaigns", label: "campaigns" },
        { href: "/docs", label: "docs" },
      ]}
      />
    </div>
  );
}
