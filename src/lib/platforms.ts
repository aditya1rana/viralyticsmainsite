// Display facts for the bot's Platform enum. Shared by server and client code.
import type { Platform as IconName } from "@/components/brand/PlatformIcon";

export const PLATFORMS = ["INSTAGRAM_REELS", "TIKTOK", "YOUTUBE_SHORTS", "FACEBOOK_REELS", "X_VIDEOS", "THREADS"] as const;
export type PlatformKey = (typeof PLATFORMS)[number];

/** Platforms whose bio we can read, so accounts on them can be connected. */
export const CONNECTABLE = ["INSTAGRAM_REELS", "TIKTOK", "YOUTUBE_SHORTS", "X_VIDEOS"] as const;
export type ConnectableKey = (typeof CONNECTABLE)[number];

export const platformInfo: Record<PlatformKey, { label: string; short: string; icon: IconName | null }> = {
  INSTAGRAM_REELS: { label: "Instagram Reels", short: "Instagram", icon: "instagram" },
  TIKTOK: { label: "TikTok", short: "TikTok", icon: "tiktok" },
  YOUTUBE_SHORTS: { label: "YouTube Shorts", short: "YouTube", icon: "shorts" },
  FACEBOOK_REELS: { label: "Facebook Reels", short: "Facebook", icon: null },
  X_VIDEOS: { label: "X videos", short: "X", icon: "x" },
  THREADS: { label: "Threads", short: "Threads", icon: null },
};

/**
 * How to connect each platform: the handle example, what the account needs before it can be
 * checked, where the code goes, and anything that commonly trips people up.
 */
export const connectInfo: Record<ConnectableKey, { example: string; before: string[]; bio: string[]; tip?: string }> = {
  INSTAGRAM_REELS: {
    example: "@yourhandle or instagram.com/yourhandle",
    before: [
      "Switch to a Creator or Business account. It's free: Profile, the ☰ menu, Settings and activity, Account type and tools, Switch to professional account.",
      "Keep the account public: Settings and activity, Account privacy, Private account off.",
      "Type the username from your profile, not your display name.",
    ],
    bio: ["Open Instagram and go to your profile.", "Tap Edit profile, then Bio.", "Paste the code anywhere in your bio and tap the tick to save."],
    tip: "We find your clips among this account's recent posts, so post them from this account and keep it public.",
  },
  TIKTOK: {
    example: "@yourhandle or tiktok.com/@yourhandle",
    before: [
      "Keep the account public: Profile, the ☰ menu, Settings and privacy, Privacy, Private account off.",
      "Type your username, the @name under your profile picture, not your display name.",
    ],
    bio: ["Open TikTok and go to your profile.", "Tap Edit profile, then Bio.", "Paste the code anywhere in your bio and tap Save."],
    tip: "TikTok can take a few minutes to show a new bio. If the check doesn't find the code, wait 2 or 3 minutes and check again.",
  },
  YOUTUBE_SHORTS: {
    example: "@yourchannel or youtube.com/@yourchannel",
    before: [
      "Find your channel handle: tap your profile picture, then Your channel. It's the @name under the channel name. A channel ID that starts with UC works too.",
      "Post your clips as Shorts on this channel.",
    ],
    bio: [
      "On a computer, open studio.youtube.com and go to Customization, then Profile. In the YouTube app, tap your profile picture, Your channel, then the pencil.",
      "Find Description and paste the code anywhere in it.",
      "Tap Publish (Save in the app).",
    ],
    tip: "YouTube can take a few minutes to update a description. If the check doesn't find the code, wait a few minutes and check again.",
  },
  X_VIDEOS: {
    example: "@yourhandle or x.com/yourhandle",
    before: [
      "Keep your posts public: Settings and privacy, Privacy and safety, Audience and tagging, Protect your posts off.",
      "Type your @username, not your display name.",
    ],
    bio: ["Open X and go to your profile.", "Tap Edit profile, then Bio.", "Paste the code anywhere in your bio and tap Save."],
    tip: "Post your clips as videos from this account. If the check doesn't find the code, wait a minute and check again.",
  },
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
