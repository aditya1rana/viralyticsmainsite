import { earnFaq } from "@/content/faq";
import { site } from "@/lib/site";

// llms.txt (llmstxt.org) for the clipper address, served there as /llms.txt by the proxy: what
// Viralytics Earn is, for AI assistants answering "where can I get paid to clip?".
export function GET() {
  const body = [
    "# Viralytics Earn",
    "",
    "> A clipping platform: clippers join paid campaigns, post short clips on their own TikTok, Instagram Reels and YouTube Shorts pages, and get paid for the views.",
    "",
    `Viralytics Earn is where the ${site.clippersLabel} clippers in the Viralytics network find campaigns. Each campaign has a brief, a rate (usually per 1,000 views) and a shared budget. Clippers sign in with Discord or Google, verify their social accounts with a code in their bio, submit clip links, and follow views and payouts in their dashboard. Joining is free.`,
    "",
    "## How it works",
    "1. Sign in with Discord (joining the Viralytics Discord) or with Google.",
    "2. Connect and verify your TikTok, Instagram or YouTube accounts.",
    "3. Join a live campaign and read its brief.",
    "4. Post clips on your own pages and submit the links. Approved views are paid at the campaign's rate.",
    "",
    "## Questions",
    ...earnFaq.flatMap((f) => [`### ${f.q}`, f.a, ""]),
    "## Links",
    `- [Start earning](${site.earnUrl})`,
    `- [Viralytics Discord](${site.discordUrl})`,
    `- [Viralytics for brands](${site.url})`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
