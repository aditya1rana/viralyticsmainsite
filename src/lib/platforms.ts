// Display facts for the bot's Platform enum. Shared by server and client code.
import type { Platform as IconName } from "@/components/brand/PlatformIcon";

export const PLATFORMS = ["INSTAGRAM_REELS", "TIKTOK", "YOUTUBE_SHORTS", "FACEBOOK_REELS", "X_VIDEOS", "THREADS"] as const;
export type PlatformKey = (typeof PLATFORMS)[number];

/** Platforms whose bio we can read, so accounts on them can be connected. */
export const CONNECTABLE = ["INSTAGRAM_REELS", "TIKTOK", "YOUTUBE_SHORTS"] as const;
export type ConnectableKey = (typeof CONNECTABLE)[number];

export const platformInfo: Record<PlatformKey, { label: string; short: string; icon: IconName | null }> = {
  INSTAGRAM_REELS: { label: "Instagram Reels", short: "Instagram", icon: "instagram" },
  TIKTOK: { label: "TikTok", short: "TikTok", icon: "tiktok" },
  YOUTUBE_SHORTS: { label: "YouTube Shorts", short: "YouTube", icon: "shorts" },
  FACEBOOK_REELS: { label: "Facebook Reels", short: "Facebook", icon: null },
  X_VIDEOS: { label: "X videos", short: "X", icon: "x" },
  THREADS: { label: "Threads", short: "Threads", icon: null },
};

export const connectInfo: Record<ConnectableKey, { example: string; bioWhere: string }> = {
  INSTAGRAM_REELS: { example: "@yourhandle or instagram.com/yourhandle", bioWhere: "Instagram, Edit profile, Bio" },
  TIKTOK: { example: "@yourhandle or tiktok.com/@yourhandle", bioWhere: "TikTok, Edit profile, Bio" },
  YOUTUBE_SHORTS: { example: "@yourchannel or youtube.com/@yourchannel", bioWhere: "YouTube Studio, Customization, Basic info, Description" },
};

export const isConnectable = (p: string): p is ConnectableKey => (CONNECTABLE as readonly string[]).includes(p);

// Same lists the bot offers in Discord, so a niche set on the site reads the same there.
export const NICHES = [
  ["COMEDY", "Comedy"], ["MEMES", "Memes"], ["SPORTS", "Sports"], ["GAMING", "Gaming"], ["STREAMERS", "Streamer clips"],
  ["PODCASTS", "Podcast clips"], ["MOTIVATION", "Motivation"], ["LIFESTYLE", "Lifestyle"], ["FINANCE", "Finance and business"],
  ["TECH", "Tech and AI"], ["MUSIC", "Music"], ["ENTERTAINMENT", "Movies, TV and anime"], ["EDUCATION", "Education"],
  ["NEWS", "News and commentary"], ["FASHION", "Fashion and beauty"], ["FITNESS", "Fitness"], ["FOOD", "Food"],
  ["TRAVEL", "Travel"], ["CARS", "Cars"], ["GENERAL", "General"], ["OTHER", "Other"],
] as const;

export const AUDIENCES = [
  ["TIER1", "Tier 1 (US, UK, CA, AU)"], ["US", "Mostly US"], ["UK", "Mostly UK"], ["EUROPE", "Mostly Europe"],
  ["INDIA", "Mostly India"], ["SEA", "Southeast Asia"], ["LATAM", "Latin America"], ["MENA", "Middle East and North Africa"],
  ["AFRICA", "Africa"], ["GLOBAL", "Global"], ["UNKNOWN", "Not sure"],
] as const;

export const nicheLabel = (v?: string | null) => NICHES.find(([k]) => k === v)?.[1] ?? "Not set";
export const audienceLabel = (v?: string | null) => AUDIENCES.find(([k]) => k === v)?.[1] ?? "Not set";
