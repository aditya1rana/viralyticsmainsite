// Service definitions shared by /services and /services/[slug].

export type Service = {
  id: string;
  n: string;
  /** Title and description in search results. */
  seo?: { title: string; description: string };
  title: string;
  lead: string;
  body: string;
  get: string[];
  workflow: string[];
  forWho: string[];
  visual: "cut" | "fan" | "variants" | "pipeline";
  href: string;
  link?: { href: string; label: string };
};

export const services: Service[] = [
  {
    id: "short-form-clipping",
    href: "/services/short-form-clipping",
    n: "01",
    title: "Short-form content clipping",
    seo: {
      title: "Short-form video clipping service",
      description: "We find the strongest moments in your podcasts, interviews and videos and cut them into captioned clips for TikTok, Instagram Reels and YouTube Shorts.",
    },
    lead: "Long-form in. Short-form that holds attention out.",
    body: "We transform podcasts, interviews, YouTube videos, creator and brand content, promotional and educational videos, and raw footage into short-form videos for Instagram Reels, TikTok and YouTube Shorts. The job is to find the moments worth watching, open with a hook and cut each piece for the platform it's going to. Depending on the campaign, editors follow your guidelines exactly or work with creative freedom.",
    get: ["Short-form video editing", "Multiple content variations", "Captions and subtitles", "Engaging hooks", "Platform-specific editing", "Scalable content production"],
    workflow: ["Share your source content", "We identify the strongest moments", "Clips are edited per platform", "You review and approve"],
    forWho: ["Podcasts", "Interviews", "YouTube videos", "Brand & business content", "Educational content", "Raw footage"],
    visual: "cut",
  },
  {
    id: "content-distribution",
    href: "/services/content-distribution",
    n: "02",
    title: "Reposting & distribution",
    seo: {
      title: "Clip distribution on 1,000+ creator pages",
      description: "Your approved clips, posted exactly as supplied by 1,000+ clippers on their own TikTok, Instagram Reels and YouTube Shorts pages, with views tracked.",
    },
    lead: "Your approved clips, published across a thousand pages.",
    body: "Rather than publishing only on your own accounts, your content goes out through our network of 1,000+ independent clippers. In a reposting campaign, clippers publish ready-made edits exactly as supplied, so every clip that goes live is one you've already approved and your brand identity stays consistent.",
    get: ["Access to 1,000+ clippers", "Multi-platform distribution", "Wider opportunities for organic reach", "Scalable campaigns", "Campaign coordination", "View and performance tracking"],
    workflow: ["You supply or approve the clips", "We brief the clipping network", "Clippers publish per instructions", "Submissions and views are tracked"],
    forWho: ["Creators with edited clips", "Podcasts", "Artists & musicians", "Brands with promo content", "Large-scale distribution"],
    visual: "fan",
    link: { href: "/campaigns/reposting", label: "How reposting campaigns work" },
  },
  {
    id: "creative",
    href: "/campaigns/creative-clipping",
    n: "03",
    title: "Creative clipping",
    lead: "Give the network your footage. Get a thousand different takes.",
    body: "Clippers receive your source footage and create their own short-form edits within the campaign guidelines. They experiment with hooks, editing styles, captions, subtitles, transitions, trending audio and formats — so your content shows up in many native-feeling versions, each with a different shot at finding its audience.",
    get: ["Many unique edits from one source", "Platform-native creative", "Different hooks and formats tested", "Guideline-based review", "Eligible view tracking"],
    workflow: ["Share footage and guidelines", "Clippers create their own edits", "Submissions are reviewed", "Eligible views are tracked"],
    forWho: ["Podcasters", "YouTubers", "Content creators", "AI startups", "SaaS companies", "Brands with footage libraries"],
    visual: "variants",
    link: { href: "/campaigns/creative-clipping", label: "How creative clipping works" },
  },
  {
    id: "end-to-end",
    href: "/campaigns/end-to-end",
    n: "04",
    title: "End-to-end campaigns",
    lead: "One partner, from first footage to final report.",
    body: "Viralytics handles the broader process — clipping and editing through to distribution and campaign coordination. Depending on your requirements, we coordinate content collection, clip creation, guidelines, distribution, publishing, performance monitoring and reporting. The exact scope is customized for each campaign.",
    get: ["A single accountable team", "Editing plus distribution", "Campaign guidelines written for you", "Monitoring and reporting", "Ongoing optimization"],
    workflow: ["Discovery and planning", "Production and guidelines", "Distribution and publishing", "Monitoring, reporting, optimization"],
    forWho: ["Teams without editors", "Founders & personal brands", "Product launches", "Anyone who wants it handled"],
    visual: "pipeline",
    link: { href: "/campaigns/end-to-end", label: "How end-to-end campaigns work" },
  },
];


export const getService = (id: string) => services.find((s) => s.id === id);
