export type CampaignModel = {
  slug: "reposting" | "creative-clipping" | "end-to-end";
  code: string;
  name: string;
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
};

export const campaigns: CampaignModel[] = [
  {
    slug: "reposting",
    code: "A",
    name: "Reposting campaigns",
    short: "Reposting",
    tagline: "Your approved edits. A thousand more places to live.",
    summary:
      "You supply finished short-form clips, or approved editors prepare them for you. Once the edits are signed off, they go to our clipping network and are published exactly as approved, following the campaign's posting instructions.",
    whyItWorks:
      "Every clip that goes out is one you have already seen and approved, so your brand identity stays intact. Nobody improvises a new edit, caption style or message on your behalf. You get the scale of a distributed network with the consistency of a single in-house channel.",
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
  },
  {
    slug: "creative-clipping",
    code: "B",
    name: "Creative clipping campaigns",
    short: "Creative clipping",
    tagline: "Raw footage in. A thousand different takes out.",
    summary:
      "Clippers receive your source footage or long-form videos and create their own short-form edits, within the campaign's guidelines. Each clipper finds the moments they think will land and cuts them in a way that feels native to their page and platform.",
    whyItWorks:
      "Different editors spot different moments and try different hooks, captions, pacing and formats. That spread of creative angles gives your content far more chances to find the audience it resonates with than a single edit ever could.",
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
  },
  {
    slug: "end-to-end",
    code: "C",
    name: "End-to-end campaigns",
    short: "End-to-end",
    tagline: "Hand us the content. We run the whole thing.",
    summary:
      "Viralytics coordinates the full process, from collecting source content and producing clips to briefing the network, publishing across platforms, monitoring performance and reporting back. The exact scope is shaped around each campaign.",
    whyItWorks:
      "One team owns the campaign from first footage to final report, so nothing falls between an editor, a distributor and a spreadsheet. You stay in the loop on decisions without carrying the operational load.",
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
  },
];

export const getCampaign = (slug: string) => campaigns.find((c) => c.slug === slug);
