import { site } from "@/lib/site";

/** The clipper address's robots.txt, served there as /robots.txt by the proxy. */
export function GET() {
  const body = ["User-Agent: *", "Allow: /", "Disallow: /api/", "", `Sitemap: ${site.earnUrl}/sitemap.xml`, ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
