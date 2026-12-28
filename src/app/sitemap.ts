import type { MetadataRoute } from "next";
import { campaigns } from "@/content/campaigns";
import { publishedCaseStudies } from "@/content/caseStudies";
import { docs } from "@/content/docs";
import { guides } from "@/content/guides";
import { platforms } from "@/content/platforms";
import { services } from "@/content/services";
import { solutions } from "@/content/solutions";
import { site } from "@/lib/site";

/**
 * When the words on these pages last really changed. Search engines stop trusting these dates if they
 * move without a real change, so update one only together with its page. Pages without a date have none.
 */
const CHANGED = "2026-12-28";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [path: string, priority: number, changed?: string][] = [
    ["", 1, CHANGED],
    ["/services", 0.9],
    ["/campaigns", 0.9],
    ["/solutions", 0.8],
    ["/guides", 0.8, CHANGED],
    ["/platforms", 0.7],
    ["/how-it-works", 0.7],
    ["/work", 0.8],
    ["/case-studies", 0.8],
    ["/about", 0.7, CHANGED],
    ["/contact", 0.8],
    ["/earn", 0.9],
    ["/docs", 0.6],
    ["/support", 0.5],
    ["/trust", 0.5],
    ["/security", 0.4],
    ["/status", 0.3],
    ["/privacy", 0.3],
    ["/terms", 0.3],
    ["/cookies", 0.2],
    ["/data-deletion", 0.2],
  ];
  const entry = (path: string, priority: number, changed?: string) => ({ url: `${site.url}${path}`, priority, ...(changed ? { lastModified: changed } : {}) });

  return [
    ...pages.map(([path, priority, changed]) => entry(path, priority, changed)),
    ...guides.map((g) => entry(`/guides/${g.slug}`, 0.8, g.updated)),
    ...campaigns.map((c) => entry(`/campaigns/${c.slug}`, 0.8)),
    ...publishedCaseStudies.map((c) => entry(`/case-studies/${c.slug}`, 0.7)),
    ...services.filter((s) => s.href.startsWith("/services/")).map((s) => entry(s.href, 0.8)),
    ...solutions.map((s) => entry(`/solutions/${s.slug}`, 0.7, CHANGED)),
    ...platforms.map((p) => entry(`/platforms/${p.slug}`, 0.6, CHANGED)),
    ...docs.map((d) => entry(`/docs/${d.slug}`, 0.5)),
  ];
}
