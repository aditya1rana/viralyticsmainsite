// Single source of truth for brand facts, links and navigation.
// Edit here; every page and component reads from this file.

export const site = {
  name: "Viralytics",
  // One address for everyone: brands and creators at "/", clippers at "/earn". The switch in the
  // header moves between the two.
  url: "https://www.viralytics.online",
  earnUrl: "https://www.viralytics.online/earn",
  // Addresses that serve this site (a visit coming from one of them isn't counted as a referral).
  hosts: ["www.viralytics.online", "viralytics.online", "viralyticsmainsite.vercel.app"] as string[],
  // Retired addresses: every page redirects to the same path on the new address, so old links work.
  // `home` is where that address's front page lives now.
  movedHosts: {
    "brands.viralytics.online": { to: "www.viralytics.online", home: "/" },
    "earn.viralytics.online": { to: "www.viralytics.online", home: "/earn" },
    "viralytics-earn.vercel.app": { to: "www.viralytics.online", home: "/earn" },
  } as Record<string, { to: string; home: string }>,
  tagline: "Your content. Everywhere.",
  description:
    "Viralytics is a clipping agency. We turn long videos into short clips, posted by 1,000+ clippers on TikTok, Instagram Reels and YouTube Shorts.",
  founders: ["Aditya", "Parampreet"],
  // Fallback when the live Discord count is unavailable.
  clippers: 1000,
  clippersLabel: "1,000+",
  // Network totals supplied by Viralytics. Update here when they change.
  postsPublished: 50000,
  postsPublishedLabel: "50,000+",
  accounts: 4000,
  accountsLabel: "4,000+",
  email: "viralyticsofficial@gmail.com",
  bookingUrl: "https://cal.com/viralytics-oaw1jf",
  discordUrl: "https://discord.com/invite/gCgdjB86RP",
  discordInviteCode: "gCgdjB86RP",
  // Public company profiles (LinkedIn, Instagram, X, Clutch, Crunchbase…). Add each full link here once it exists:
  // search engines and AI assistants use them to tell this Viralytics from others with the same name.
  profiles: [] as string[],
  // Last time the legal and policy pages were materially revised.
  policyUpdated: "7 December 2026",
} as const;

export type NavItem = { label: string; href: string; description?: string };

export const primaryNav: NavItem[] = [
  { label: "Services", href: "/services" },
  { label: "Campaigns", href: "/campaigns" },
  { label: "Solutions", href: "/solutions" },
  { label: "Portfolio", href: "/work" },
  { label: "Results", href: "/case-studies" },
  { label: "About", href: "/about" },
];

/** The clipper side's own places. */
export const clipperNav: NavItem[] = [
  { label: "How it works", href: "/earn#how" },
  { label: "Your pay", href: "/earn#pay" },
  { label: "Questions", href: "/earn#questions" },
];

export const footerNav: { title: string; items: (NavItem & { external?: boolean })[] }[] = [
  {
    title: "Solutions",
    items: [
      { label: "Short-form clipping", href: "/services/short-form-clipping" },
      { label: "Content distribution", href: "/services/content-distribution" },
      { label: "Reposting campaigns", href: "/campaigns/reposting" },
      { label: "Creative clipping", href: "/campaigns/creative-clipping" },
      { label: "End-to-end campaigns", href: "/campaigns/end-to-end" },
      { label: "How it works", href: "/how-it-works" },
      { label: "Platforms", href: "/platforms" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About us", href: "/about" },
      { label: "Who we work with", href: "/solutions" },
      { label: "Portfolio", href: "/work" },
      { label: "Case studies", href: "/case-studies" },
      { label: "For clippers", href: "/earn" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Resources",
    items: [
      { label: "Guides", href: "/guides" },
      { label: "Docs", href: "/docs" },
      { label: "Support", href: "/support" },
      { label: "System status", href: "/status" },
      { label: "Trust center", href: "/trust" },
      { label: "Security", href: "/security" },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
      { label: "Cookie policy", href: "/cookies" },
      { label: "Data deletion", href: "/data-deletion" },
    ],
  },
];
