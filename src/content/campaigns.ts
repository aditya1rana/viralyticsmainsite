export type CampaignModel = {
  slug: "reposting" | "creative-clipping" | "end-to-end";
  code: string;
  name: string;
  /** Title and description in search results. */
  seo: { title: string; description: string };
  short: string;
  tagline: string;
  summary: string;
  whyItWorks: string;
  whoEdits: string;
  brandControl: 1 | 2 | 3;
  creativeRange: 1 | 2 | 3;
  involvement: 1 | 2 | 3;
  youProvide: string[];
  weHandle: string[];
  flow: { title: string; body: string }[];
  idealFor: string[];
  bestWhen: string;
  /** The model's one big idea, shown large on its page. */
  statement?: { lead: string; body: string };
};

export const campaigns: CampaignModel[] = [
  {
    slug: "reposting",
    code: "A",
    name: "Reposting campaigns",
    seo: {
      title: "Reposting campaigns for approved clips",
      description: "You approve every edit, and our clippers post it exactly as supplied on their own pages. How a reposting campaign works and when to choose one.",
    },
    short: "Reposting",
    tagline: "Your approved edits. A thousand more places to live.",
    summary:
      "You approve the edits. Our clippers post them exactly as made, across hundreds of pages.",
    whyItWorks:
      "Every clip is one you signed off, so your brand looks and sounds the same everywhere it shows up.",
    whoEdits: "You, or approved editors, before launch",
    brandControl: 3,
    creativeRange: 1,
    involvement: 2,
    youProvide: [
      "Finished short-form clips, or raw footage for approved editors to cut",
      "Brand guidelines and any must-include mentions or tags",
      "Posting instructions: platforms, captions, timing",
    ],
    weHandle: [
      "Clip preparation and approval rounds where needed",
      "Briefing the clipping network",
      "Distribution across clipper pages",
      "Submission tracking and reporting to the agreed metrics",
    ],
    flow: [
      { title: "Clips in", body: "You send ready-made edits, or footage for approved editors to prepare." },
      { title: "You approve", body: "Nothing moves until you have signed off on every edit." },
      { title: "Network posts", body: "Clippers publish the approved clips as supplied, per the campaign brief." },
      { title: "Tracked", body: "Submissions and eligible views are monitored to the agreed metrics." },
    ],
    idealFor: [
      "Creators who already have edited clips",
      "Podcasts with a defined visual style",
      "Artists and musicians promoting a release",
      "Brands with approved promotional content",
      "Businesses that need large-scale, on-message distribution",
    ],
    bestWhen: "Brand consistency matters more than creative variety.",
    statement: {
      lead: "Repetition builds recall.",
      body: "The goal isn't to reach 1 million people once. It's to become the first brand 1,000 people remember when they need you.",
    },
  },
  {
    slug: "creative-clipping",
    code: "B",
    name: "Creative clipping campaigns",
    seo: {
      title: "Creative clipping campaigns",
      description: "Send footage and guidelines. Clippers cut their own versions with different hooks and formats, and we review what they submit. See how it works.",
    },
    short: "Creative clipping",
    tagline: "Raw footage in. A thousand different takes out.",
    summary:
      "Send us footage. Clippers cut their own takes, inside your guidelines.",
    whyItWorks:
      "Different editors spot different moments, and try different hooks and formats.",
    whoEdits: "Clippers, within your guidelines",
    brandControl: 2,
    creativeRange: 3,
    involvement: 1,
    youProvide: [
      "Long-form videos, podcasts, streams or raw footage",
      "Campaign guidelines: what's on and off limits",
      "Any required mentions, links or tags",
    ],
    weHandle: [
      "Writing and distributing the campaign brief",
      "Coordinating clippers across platforms",
      "Reviewing submissions against your guidelines",
      "Tracking eligible views and reporting",
    ],
    flow: [
      { title: "Footage in", body: "You share source material and the rules of the campaign." },
      { title: "Clippers create", body: "Editors cut their own hooks, captions, transitions and formats." },
      { title: "Reviewed", body: "Submissions are checked against your campaign guidelines." },
      { title: "Tracked", body: "Eligible views are monitored to the agreed metrics." },
    ],
    idealFor: [
      "Podcasters with long conversations to mine",
      "YouTubers and content creators",
      "AI startups and SaaS companies",
      "Brands with large libraries of existing footage",
    ],
    bestWhen: "You want maximum creative angles and volume from the same source.",
    statement: {
      lead: "Volume finds the winner.",
      body: "Nobody can predict which clip takes off. So we don't guess: a hundred clippers cut a hundred takes, and your audience picks the winner.",
    },
  },
  {
    slug: "end-to-end",
    code: "C",
    name: "End-to-end campaigns",
    seo: {
      title: "End-to-end clipping campaigns",
      description: "We collect your footage, make the clips, run the clippers and report back. One team for the whole clipping campaign, from first call to final report.",
    },
    short: "End-to-end",
    tagline: "Hand us the content. We run the whole thing.",
    summary:
      "We collect the content, make the clips, run the network and report back.",
    whyItWorks:
      "One point of contact, one plan, and one report at the end.",
    whoEdits: "Viralytics editors and clippers, as scoped",
    brandControl: 3,
    creativeRange: 2,
    involvement: 1,
    youProvide: ["Your goals and audience", "Access to source content", "Approval on key decisions"],
    weHandle: [
      "Source content collection",
      "Editing and clip creation",
      "Campaign guidelines",
      "Clipper distribution",
      "Publishing across platforms",
      "Performance monitoring",
      "Campaign reporting",
    ],
    flow: [
      { title: "Collect", body: "We gather your source content and campaign goals." },
      { title: "Produce", body: "Clips are edited and guidelines written." },
      { title: "Distribute", body: "The network publishes across the agreed platforms." },
      { title: "Report", body: "Performance is monitored, reported and fed back into the plan." },
    ],
    idealFor: [
      "Teams without in-house editing capacity",
      "Founders and personal brands",
      "Companies launching a product or campaign",
      "Anyone who wants one accountable partner",
    ],
    bestWhen: "You want results without managing the moving parts.",
    statement: {
      lead: "You make the calls. We do the work.",
      body: "No editors to hire, no clippers to manage, no spreadsheets to chase. One team, from first footage to final report.",
    },
  },
];

export const getCampaign = (slug: string) => campaigns.find((c) => c.slug === slug);
