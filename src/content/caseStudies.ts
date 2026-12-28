/**
 * Case studies. Figures come from the campaign's clips as tracked in the Viralytics database, or from the
 * owner where noted on the entry. Never round up or invent a number.
 * Set `published: false` to hide a study everywhere without deleting it.
 * Leave a field undefined when it isn't known — the layout omits it rather than inventing it.
 */
export type CaseStudy = {
  slug: string;
  published: boolean;
  client: string;
  title: string;
  category: string;
  platforms: string[];
  headline: { value: string; label: string };
  metrics: { value: string; label: string }[];
  objective?: string;
  approach?: string;
  videos?: number;
  summary: string;
  /** Shorter version of the summary for search results, when it runs past about 155 characters. */
  seoDescription?: string;
  screenshots?: { src: string; alt: string }[];
  /** Id of a clip in `reels.ts` from this campaign, shown beside the study (it plays on hover). */
  reel?: string;
  /** When the campaign ran, e.g. "30 Aug – 6 Dec 2026", or "Live since 9 Dec 2026". */
  period?: string;
  /** For a live campaign: the date the figures were taken. */
  asOf?: string;
};

export const caseStudies: CaseStudy[] = [
  {
    // Clips uploaded and clippers are the owner's figures (2026-12-14). The views stay at the 15M+ published before;
    // the database's approved clips alone had 16,662,340 views and 239,189 likes on that day (Instagram Reels).
    slug: "zarna-garg",
    published: true,
    client: "Zarna Garg",
    title: "Zarna Garg on Instagram Reels",
    category: "Comedy · Personal brand",
    platforms: ["Instagram Reels"],
    headline: { value: "15M+", label: "Instagram Reels views" },
    metrics: [
      { value: "15M+", label: "Instagram Reels views" },
      { value: "1,563", label: "Clips uploaded" },
      { value: "300+", label: "Clippers" },
    ],
    videos: 1563,
    period: "4 Aug – 11 Dec 2026",
    summary:
      "300+ clippers uploaded 1,563 clips of comedian Zarna Garg to Instagram Reels, reaching more than 15 million views.",
  },
  {
    // Database, 14 Dec 2026: 6 approved clips, 5,090,426 views, 284,409 likes, all Instagram Reels, 2 clippers.
    slug: "somesome",
    // Hidden at the owner's request (2026-12-14); kept for the record.
    published: false,
    client: "SOMESOME",
    title: "SOMESOME on Instagram Reels",
    category: "Instagram Reels campaign",
    platforms: ["Instagram Reels"],
    headline: { value: "5M+", label: "Instagram Reels views" },
    metrics: [
      { value: "5,090,426", label: "Views" },
      { value: "6", label: "Clips" },
      { value: "848K", label: "Average views per clip" },
      { value: "284,409", label: "Likes" },
    ],
    videos: 6,
    period: "30 Aug – 6 Dec 2026",
    summary:
      "Six clips, published by our clippers on their own Instagram Reels pages, reached 5,090,426 views and 284,409 likes: about 848,000 views per clip, tracked clip by clip.",
  },
  {
    // The ZLarp campaign, shown unnamed at the owner's request (2026-12-14). Views, clips and clippers are the
    // owner's figures (1.5M views, 367 clips uploaded, 183 clippers). The database's approved-clip totals on that
    // day were lower: 753,000 views from 38 approved clips by 8 clippers (YouTube Shorts and Instagram Reels).
    slug: "health-app",
    published: true,
    client: "Health app",
    title: "A health app on YouTube Shorts and Instagram Reels",
    category: "Health app · Shorts & Reels campaign",
    platforms: ["YouTube Shorts", "Instagram Reels"],
    headline: { value: "1.5M", label: "Views" },
    metrics: [
      { value: "1.5M", label: "Views" },
      { value: "367", label: "Clips uploaded" },
      { value: "183", label: "Clippers" },
      { value: "2", label: "Platforms" },
    ],
    videos: 367,
    period: "10 Nov – 7 Dec 2026",
    summary:
      "183 clippers uploaded 367 clips for a health app across YouTube Shorts and Instagram Reels, reaching 1.5M views.",
  },
  {
    // Database, 14 Dec 2026: campaign live since 9 Dec; 4 approved clips, 91,900 views, 2,587 likes (Instagram Reels);
    // 93 clips still in review.
    slug: "duel",
    published: true,
    client: "Duel",
    title: "Duel: a live clipping campaign",
    category: "Live campaign · Highlights & reactions",
    platforms: ["Instagram Reels"],
    headline: { value: "91.9K", label: "Views from the first 4 approved clips" },
    metrics: [
      { value: "91,900", label: "Views so far" },
      { value: "4", label: "Clips approved" },
      { value: "93", label: "Clips in review" },
      { value: "2,587", label: "Likes" },
    ],
    videos: 4,
    period: "Live since 9 Dec 2026",
    asOf: "14 Dec 2026",
    reel: "london-blackjack",
    seoDescription: "A creative clipping campaign that's live now. The first 4 approved clips reached 91,900 views by 14 December 2026, with 93 more in review.",
    summary:
      "A creative clipping campaign that is running now: clippers cut best plays, funny moments, reactions and highlights into short clips for their own pages. The first 4 approved clips have reached 91,900 views, with 93 more in review.",
  },
];

export const publishedCaseStudies = caseStudies.filter((c) => c.published);
export const getCaseStudy = (slug: string) => publishedCaseStudies.find((c) => c.slug === slug);
