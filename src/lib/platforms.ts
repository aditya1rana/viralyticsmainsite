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

// Niche keys are stored on the account as plain text and compared as-is by campaign rules, here and
// in the bot. The first block are the bot's own keys; the rest are site additions. Never rename a key.
export const NICHES = [
  ["PODCASTS", "Podcast clips"], ["STREAMERS", "Streamer clips"], ["COMEDY", "Comedy"], ["MEMES", "Memes"],
  ["SPORTS", "Sports"], ["GAMING", "Gaming"], ["MOTIVATION", "Motivation"], ["LIFESTYLE", "Lifestyle"],
  ["FINANCE", "Finance and business"], ["TECH", "Tech and AI"], ["MUSIC", "Music"], ["ENTERTAINMENT", "Movies, TV and anime"],
  ["EDUCATION", "Education"], ["NEWS", "News and commentary"], ["FASHION", "Fashion and beauty"], ["FITNESS", "Fitness"],
  ["FOOD", "Food"], ["TRAVEL", "Travel"], ["CARS", "Cars"],
  ["CELEBRITY", "Celebrities and pop culture"], ["RELATIONSHIPS", "Dating and relationships"], ["HEALTH", "Health and wellness"],
  ["SELF_IMPROVEMENT", "Self improvement"], ["CRYPTO", "Crypto and trading"], ["REAL_ESTATE", "Real estate"],
  ["MARKETING", "Marketing and side hustles"], ["SCIENCE", "Science and space"], ["HISTORY", "History"],
  ["POLITICS", "Politics"], ["TRUE_CRIME", "True crime and mystery"], ["ANIMALS", "Animals and pets"],
  ["PARENTING", "Parenting and family"], ["DIY", "DIY and crafts"], ["ART", "Art and design"], ["DANCE", "Dance"],
  ["BOOKS", "Books and stories"], ["LUXURY", "Luxury"], ["FAITH", "Faith and spirituality"], ["ASMR", "ASMR and satisfying"],
  ["OUTDOORS", "Outdoors and adventure"], ["HOME", "Home and interiors"], ["KIDS", "Kids and family friendly"],
  ["GENERAL", "General, a bit of everything"], ["OTHER", "Other"], ["UNKNOWN", "Not sure"],
] as const;

/** Extra words people search for, so "gym" finds Fitness and "anime" finds Movies, TV and anime. */
export const NICHE_KEYWORDS: Partial<Record<(typeof NICHES)[number][0], string>> = {
  PODCASTS: "podcast interview talk show", STREAMERS: "twitch kick stream streamer", COMEDY: "funny skits standup",
  MEMES: "meme funny", SPORTS: "football soccer nba basketball cricket ufc mma boxing f1", GAMING: "games fortnite minecraft gta",
  MOTIVATION: "mindset quotes grind", FINANCE: "money business entrepreneur stocks investing", TECH: "ai gadgets coding software",
  MUSIC: "rap hiphop songs artist", ENTERTAINMENT: "movies film tv shows anime series", EDUCATION: "learning facts tips how to",
  NEWS: "commentary current events", FASHION: "beauty makeup skincare style outfits", FITNESS: "gym workout bodybuilding training",
  FOOD: "cooking recipes chef restaurant", TRAVEL: "places countries", CARS: "auto racing supercars", CELEBRITY: "gossip drama",
  RELATIONSHIPS: "dating love", HEALTH: "wellness nutrition", CRYPTO: "bitcoin trading forex", MARKETING: "side hustle ecommerce",
  ANIMALS: "dogs cats pets", ART: "drawing design", BOOKS: "reading storytime reddit stories", FAITH: "religion",
  GENERAL: "everything mixed variety", UNKNOWN: "dont know not sure",
};

// Audience by country tier, the way brands buy views. Older region values stay readable below.
export const AUDIENCES = [
  ["TIER1", "Tier 1", "Mostly US, UK, Canada, Australia and Western Europe"],
  ["TIER2", "Tier 2", "Mostly Eastern Europe, Latin America and the Middle East"],
  ["TIER3", "Tier 3", "Mostly India, Southeast Asia and Africa"],
  ["UNKNOWN", "Not sure", "You haven't checked where your viewers are"],
] as const;

/** Region values set before the tier picker. Shown as they are; owners are asked to pick a tier. */
const LEGACY_AUDIENCES: Record<string, string> = {
  US: "Mostly US", UK: "Mostly UK", EUROPE: "Mostly Europe", INDIA: "Mostly India", SEA: "Southeast Asia",
  LATAM: "Latin America", MENA: "Middle East and North Africa", AFRICA: "Africa", GLOBAL: "Global",
};

export const isNiche = (v: string) => NICHES.some(([k]) => k === v);
export const isAudience = (v: string) => AUDIENCES.some(([k]) => k === v);
export const nicheLabel = (v?: string | null) => (v ? (NICHES.find(([k]) => k === v)?.[1] ?? v) : "Not set");
export const audienceLabel = (v?: string | null) => (v ? (AUDIENCES.find(([k]) => k === v)?.[1] ?? LEGACY_AUDIENCES[v] ?? v) : "Not set");
/** Admin choices for campaign rules: every tier except "Not sure", plus any old value the campaign still uses. */
export const audienceRuleOptions = (current: string[]): (readonly [string, string])[] => [
  ...AUDIENCES.filter(([k]) => k !== "UNKNOWN").map(([k, l, d]) => [k, `${l} (${d.replace(/^Mostly /, "")})`] as const),
  ...current.filter((v) => !isAudience(v)).map((v) => [v, `${audienceLabel(v)} (old)`] as const),
];
