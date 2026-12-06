// Single source of truth for brand facts, links and navigation.
// Edit here; every page and component reads from this file.

export const site = {
  name: "Viralytics",
  // The brand site (services, campaigns for brands, case studies) lives on its own subdomain.
  url: "https://brands.viralytics.online",
  // The clipper side (earn page, dashboard, admin, sign-in) is the main domain.
  earnUrl: "https://www.viralytics.online",
  // Each brand address has matching clipper addresses: the live domains, and the vercel.app pair
  // used before the domain is connected. The proxy routes between the two halves of a pair; the
  // first address on each side is where the other side sends people.
  hostPairs: [
    { brand: ["brands.viralytics.online"], earn: ["www.viralytics.online", "viralytics.online"] },
  ],
  // Retired addresses: every page redirects to the same path on the new address, so old links work.
  movedHosts: { "earn.viralytics.online": "www.viralytics.online" } as Record<string, string>,
  tagline: "Your content. Everywhere.",
  description:
    "Viralytics turns long-form video into short-form clips and distributes them through a network of 1,000+ clippers across Instagram Reels, TikTok and YouTube Shorts.",
  founders: ["Aditya", "Parampreet"],
  // Fallback when the live Discord count is unavailable.
  clippers: 1000,
  clippersLabel: "1,000+",
  // Network totals supplied by Viralytics. Update here when they change.
  postsPublished: 50000,
  postsPublishedLabel: "50,000+",
  accounts: 4000,
  accountsLabel: "4,000+",
  email: "viralytics.gg@gmail.com",
  bookingUrl: "https://cal.com/viralytics-oaw1jf",
  discordUrl: "https://discord.com/invite/gCgdjB86RP",
  discordInviteCode: "gCgdjB86RP",
  // Last time the legal and policy pages were materially revised.
  policyUpdated: "14 November 2026",
} as const;

export type NavItem = { label: string; href: string; description?: string };

export const primaryNav: NavItem[] = [
  { label: "Services", href: "/services" },
  { label: "Campaigns", href: "/campaigns" },
  { label: "Solutions", href: "/solutions" },
  { label: "Reels", href: "/work" },
  { label: "Results", href: "/case-studies" },
  { label: "About", href: "/about" },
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
      { label: "Reels from the network", href: "/work" },
      { label: "Case studies", href: "/case-studies" },
      { label: "For clippers", href: "/clippers" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Resources",
    items: [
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
