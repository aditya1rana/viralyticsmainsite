import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** The clipper address's sitemap, served there as /sitemap.xml by the proxy. Its one public page is the home page. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.earnUrl, priority: 1 }];
}
