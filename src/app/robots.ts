import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

// One rule for every crawler, AI assistants included. Don't add a group for one bot (GPTBot, ClaudeBot…):
// a bot with its own group ignores this one, so it would lose the /api/ rule.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
