import type { Platform } from "@/components/brand/PlatformIcon";
import type { Faq } from "./faq";
import type { Reel } from "./reels";

export type PlatformPage = {
  slug: string;
  name: string;
  /** Title and description in search results. */
  seo: { title: string; description: string };
  icon: Platform;
  reelPlatform?: Reel["platform"];
  primary: boolean;
  short: string;
  headline: string;
  body: string;
  howWePlan: { title: string; body: string }[];
  faq: Faq[];
  /** Slugs from `guides.tsx`. */
  guides: string[];
};

export const platforms: PlatformPage[] = [
  {
    slug: "instagram-reels",
    name: "Instagram Reels",
    seo: {
      title: "Instagram Reels clipping agency",
      description: "1,000+ clippers post your clips on their own Instagram pages. How we plan for Reels, and what 1,563 clips did in one campaign.",
    },
    icon: "instagram",
    reelPlatform: "instagram",
    primary: true,
    short: "Discovery through the Reels feed and Explore.",
    headline: "Reels that reach beyond your followers.",
    body: "Reels are surfaced to people who don't follow you yet. Distributing clips across many clipper pages gives your content many entry points into that discovery feed.",
    howWePlan: [
      { title: "Vertical, captioned, hook-first", body: "Clips are edited for the full-screen vertical feed and open with a reason to keep watching." },
      { title: "Page-native posting", body: "Clippers publish on their own pages, so content reaches each page's own audience." },
      { title: "Tracked per post", body: "Each published Reel is submitted and tracked against the campaign's metrics." },
    ],
    faq: [
      { q: "How many views does a clip get on Instagram Reels?", a: "It varies a lot. In our Zarna Garg campaign, 1,563 clips reached more than 15 million views, which is about 9,600 per clip on average. Most of a campaign's views come from many clips adding up, so plan for volume." },
      { q: "Do the Reels go on my own Instagram account?", a: "No. Clippers post them on their own pages, so they reach people who don't follow you. You can still post the same clips yourself." },
      { q: "How is a paid Reel disclosed?", a: "The brief tells clippers what to use, such as Instagram's paid-partnership label or a clear #ad in the post. Using both is the safer choice." },
    ],
    guides: ["clipping-campaign-cost", "how-to-choose-a-clipping-agency"],
  },
  {
    slug: "tiktok",
    name: "TikTok",
    seo: {
      title: "TikTok clipping agency",
      description: "Many clippers, many hooks, one source video. How we run clipping campaigns on TikTok, and what to know before your clips go live there.",
    },
    icon: "tiktok",
    reelPlatform: "tiktok",
    primary: true,
    short: "Native-feeling edits for the For You feed.",
    headline: "Content that feels like it belongs on the For You feed.",
    body: "TikTok rewards content that feels native. Clippers who post there every day know the pacing, captions and formats that fit, which makes creative clipping campaigns a natural match.",
    howWePlan: [
      { title: "Platform-native edits", body: "Pacing, captions and formats that match how TikTok is actually watched." },
      { title: "Many hooks, one source", body: "Different clippers test different openings on the same footage." },
      { title: "Guidelines respected", body: "Disclosure, tagging and content rules come from the campaign brief." },
    ],
    faq: [
      { q: "Can a campaign run only on TikTok?", a: "Yes. The platforms are agreed before launch, and only posts on those platforms count. The same clips can also run on Reels and Shorts if you want more reach from one edit." },
      { q: "Reposting or creative clipping for TikTok?", a: "Creative clipping is usually the better fit, because clippers who post there every day know the pacing and sounds that feel normal. Choose reposting when the exact edit matters more." },
      { q: "How are paid TikTok posts disclosed?", a: "TikTok has a content disclosure setting for paid promotion, and the campaign brief tells clippers what else to include, such as a clear #ad." },
    ],
    guides: ["clipping-campaign-cost", "clipping-vs-influencer-marketing"],
  },
  {
    slug: "youtube-shorts",
    name: "YouTube Shorts",
    seo: {
      title: "YouTube Shorts clipping agency",
      description: "Your long videos, cut into Shorts and posted by 1,000+ clippers. How Shorts views are counted, how long clips can be and how we track them.",
    },
    icon: "shorts",
    reelPlatform: "youtube",
    primary: true,
    short: "Short-form reach inside the world's biggest video platform.",
    headline: "Short-form reach inside YouTube.",
    body: "Shorts put clips in front of YouTube's huge audience and can lead viewers back to long-form content. It's a natural home for podcast, creator and educational clips.",
    howWePlan: [
      { title: "Built from long-form", body: "Strong moments from your videos, cut for the Shorts feed." },
      { title: "Cross-platform from day one", body: "The same campaign can run on Shorts, Reels and TikTok together." },
      { title: "Tracked per post", body: "Each Short is submitted and monitored to the agreed metrics." },
    ],
    faq: [
      { q: "What counts as a view on YouTube Shorts?", a: "Since 31 March 2025 YouTube counts a view each time a Short starts to play or replays, with no minimum watch time. It also reports engaged views, for people who chose to keep watching. Ask which one a report uses." },
      { q: "How long can a Short be?", a: "Up to three minutes. Use that for a full story, not to stretch a short one." },
      { q: "Have you run a campaign on Shorts?", a: "Yes. For a health app, 183 clippers uploaded 367 clips across YouTube Shorts and Instagram Reels and reached 1.5M views." },
    ],
    guides: ["podcast-clipping", "clipping-campaign-cost"],
  },
  {
    slug: "x",
    name: "X",
    seo: {
      title: "Clipping on X (Twitter)",
      description: "When we add X to a clipping campaign, what tends to suit it, and how posts there are tracked with the rest of the campaign.",
    },
    icon: "x",
    primary: false,
    short: "Additional distribution, depending on campaign requirements.",
    headline: "Extra reach on X when the campaign calls for it.",
    body: "For some campaigns, especially news-driven, tech and personality-led content, we add distribution on X alongside the core short-form platforms.",
    howWePlan: [
      { title: "Added when relevant", body: "X is included based on your campaign's audience and goals." },
      { title: "Same brief, same rules", body: "Clippers follow the same campaign guidelines across every platform." },
      { title: "Tracked with everything else", body: "Posts on X are monitored alongside the rest of the campaign." },
    ],
    faq: [
      { q: "When is X worth adding?", a: "When your audience already talks there: news, tech, startups, crypto, sport and strong personalities. For most other campaigns, Reels, TikTok and Shorts come first." },
      { q: "Do posts on X follow the same rules?", a: "Yes. The same brief applies on every platform, and each post is submitted and tracked with the rest of the campaign." },
    ],
    guides: ["clipping-campaign-cost", "what-is-a-clipping-agency"],
  },
];

export const getPlatform = (slug: string) => platforms.find((p) => p.slug === slug);
