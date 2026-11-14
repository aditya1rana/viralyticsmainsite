import type { Platform } from "@/components/brand/PlatformIcon";
import type { Reel } from "./reels";

export type PlatformPage = {
  slug: string;
  name: string;
  icon: Platform;
  reelPlatform?: Reel["platform"];
  primary: boolean;
  short: string;
  headline: string;
  body: string;
  howWePlan: { title: string; body: string }[];
};

export const platforms: PlatformPage[] = [
  {
    slug: "instagram-reels",
    name: "Instagram Reels",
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
  },
  {
    slug: "tiktok",
    name: "TikTok",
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
  },
  {
    slug: "youtube-shorts",
    name: "YouTube Shorts",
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
  },
  {
    slug: "x",
    name: "X",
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
  },
];

export const getPlatform = (slug: string) => platforms.find((p) => p.slug === slug);
