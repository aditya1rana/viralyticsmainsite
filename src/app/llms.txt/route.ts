import { campaigns } from "@/content/campaigns";
import { earnFaq, homeFaq } from "@/content/faq";
import { docs } from "@/content/docs";
import { platforms } from "@/content/platforms";
import { services } from "@/content/services";
import { solutions } from "@/content/solutions";
import { site } from "@/lib/site";

// llms.txt (llmstxt.org): a plain summary of the site for AI assistants and answer engines, both sides,
// built from the same content the pages show.
export function GET() {
  const u = (path: string) => `${site.url}${path}`;
  const body = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} is a short-form clipping and distribution agency. Brands, podcasters and creators send long-form video; a network of ${site.clippersLabel} clippers cuts it into short clips and posts them on their own TikTok, Instagram Reels and YouTube Shorts pages. ${site.postsPublishedLabel} posts have been published across ${site.accountsLabel} accounts. Clippers who want to earn from clipping join at ${site.earnUrl}.`,
    "",
    "## Services",
    ...services.map((s) => `- [${s.title}](${u(s.href)}): ${s.lead}`),
    "",
    "## Campaign models",
    ...campaigns.map((c) => `- [${c.name}](${u(`/campaigns/${c.slug}`)}): ${c.summary}`),
    "",
    "## Who it's for",
    ...solutions.map((s) => `- [${s.title}](${u(`/solutions/${s.slug}`)}): ${s.short}`),
    "",
    "## Platforms",
    ...platforms.map((p) => `- [${p.name}](${u(`/platforms/${p.slug}`)}): ${p.short}`),
    "",
    "## Questions",
    ...homeFaq.flatMap((f) => [`### ${f.q}`, f.a, ""]),
    "## For clippers: Viralytics Earn",
    `Clippers join paid campaigns at ${site.earnUrl}, post short clips on their own TikTok, Instagram Reels and YouTube Shorts pages, and get paid for the views. Each campaign has a brief, a rate (usually per 1,000 views) and a shared budget. Joining is free.`,
    "1. Sign in with Discord (joining the Viralytics Discord) or with Google.",
    "2. Connect and verify your TikTok, Instagram or YouTube accounts.",
    "3. Join a live campaign and read its brief.",
    "4. Post clips on your own pages and submit the links. Approved views are paid at the campaign's rate.",
    "",
    ...earnFaq.flatMap((f) => [`### ${f.q}`, f.a, ""]),
    "## Docs",
    ...docs.map((d) => `- [${d.title}](${u(`/docs/${d.slug}`)}): ${d.description}`),
    "",
    "## Contact",
    `- [Contact and quotes](${u("/contact")})`,
    `- [Book a strategy call](${site.bookingUrl})`,
    `- Email: ${site.email}`,
    `- [Earn as a clipper](${site.earnUrl})`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
