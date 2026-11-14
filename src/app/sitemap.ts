import type { MetadataRoute } from "next";
import { campaigns } from "@/content/campaigns";
import { publishedCaseStudies } from "@/content/caseStudies";
import { docs } from "@/content/docs";
import { platforms } from "@/content/platforms";
import { services } from "@/content/services";
import { solutions } from "@/content/solutions";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    ["", 1],
    ["/services", 0.9],
    ["/campaigns", 0.9],
    ["/solutions", 0.8],
    ["/platforms", 0.7],
    ["/how-it-works", 0.7],
    ["/work", 0.8],
    ["/case-studies", 0.8],
    ["/about", 0.7],
    ["/contact", 0.8],
    ["/clippers", 0.7],
    ["/docs", 0.6],
    ["/support", 0.5],
    ["/trust", 0.5],
    ["/security", 0.4],
    ["/status", 0.3],
    ["/privacy", 0.3],
    ["/terms", 0.3],
    ["/cookies", 0.2],
    ["/data-deletion", 0.2],
  ] as const;

  return [
    ...pages.map(([path, priority]) => ({ url: `${site.url}${path}`, priority })),
    ...campaigns.map((c) => ({ url: `${site.url}/campaigns/${c.slug}`, priority: 0.8 })),
    ...publishedCaseStudies.map((c) => ({ url: `${site.url}/case-studies/${c.slug}`, priority: 0.7 })),
    ...services.filter((s) => s.href.startsWith("/services/")).map((s) => ({ url: `${site.url}${s.href}`, priority: 0.8 })),
    ...solutions.map((s) => ({ url: `${site.url}/solutions/${s.slug}`, priority: 0.7 })),
    ...platforms.map((p) => ({ url: `${site.url}/platforms/${p.slug}`, priority: 0.6 })),
    ...docs.map((d) => ({ url: `${site.url}/docs/${d.slug}`, priority: 0.5 })),
  ];
}
