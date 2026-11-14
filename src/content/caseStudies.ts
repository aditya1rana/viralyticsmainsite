/**
 * Case studies. Only add results that have been verified with the client.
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
  screenshots?: { src: string; alt: string }[];
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "zarna-garg",
    published: true,
    client: "Zarna Garg",
    title: "Zarna Garg on Instagram Reels",
    category: "Comedy · Personal brand",
    platforms: ["Instagram Reels"],
    headline: { value: "15M+", label: "Instagram Reels views" },
    metrics: [
      { value: "15M+", label: "Instagram Reels views" },
      { value: "92", label: "Tracked videos" },
    ],
    videos: 92,
    summary:
      "A short-form distribution campaign for comedian Zarna Garg, with clips published across our clipper network on Instagram Reels and tracked video by video.",
    screenshots: [],
  },
];

export const publishedCaseStudies = caseStudies.filter((c) => c.published);
export const getCaseStudy = (slug: string) => publishedCaseStudies.find((c) => c.slug === slug);
