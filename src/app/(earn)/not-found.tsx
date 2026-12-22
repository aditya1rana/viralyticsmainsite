import { site } from "@/lib/site";
import { NotFoundContent } from "@/components/NotFoundContent";

// A clipper page that doesn't exist, usually a campaign link that has ended. The clipper header stays.
export default function EarnNotFound() {
  return (
    <NotFoundContent
      primary={{ href: "/earn", label: "See live campaigns" }}
      secondary={{ href: site.discordUrl, label: "Ask in the Discord", external: true }}
    />
  );
}
