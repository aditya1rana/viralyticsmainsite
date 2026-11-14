import type { CampaignModel } from "./campaigns";

export type Solution = {
  slug: string;
  title: string;
  short: string;
  headline: string;
  body: string;
  source: string[];
  goals: string[];
  approach: { title: string; body: string }[];
  recommended: { model: CampaignModel["slug"]; why: string }[];
};

export const solutions: Solution[] = [
  {
    slug: "brands",
    title: "Brands & businesses",
    short: "Increase visibility, promote products and reach audiences beyond your own followers.",
    headline: "Put your brand in feeds you don't own yet.",
    body: "Your own channels reach people who already follow you. Viralytics puts your product, launch and brand content in front of new audiences by distributing it across clipper pages on Instagram Reels, TikTok and YouTube Shorts.",
    source: ["Product demos", "Promotional videos", "Brand films", "Ads and launch content", "Behind-the-scenes footage"],
    goals: ["Brand awareness", "Product launches", "Reaching new audiences", "Keeping a campaign visible over time"],
    approach: [
      { title: "On-brand by default", body: "Approved edits only, published as supplied, so your message stays consistent across every page." },
      { title: "Scale without ad fatigue", body: "Content appears as native posts on many pages, rather than a single ad slot." },
      { title: "Measured", body: "Submissions and eligible views are tracked against the metrics agreed for your campaign." },
    ],
    recommended: [
      { model: "reposting", why: "Keeps every clip exactly as your team approved it." },
      { model: "end-to-end", why: "If you'd like us to produce the clips and run the campaign." },
    ],
  },
  {
    slug: "podcasters",
    title: "Podcasters",
    short: "Turn long conversations into many short clips and distribute them at scale.",
    headline: "Every episode holds a dozen clips. Let them travel.",
    body: "A single podcast episode is full of moments that work on their own: a sharp opinion, a funny exchange, a story. We cut them into short-form clips and distribute them across the network, so new listeners find the show through the feed.",
    source: ["Full episodes", "Video podcasts", "Guest interviews", "Live recordings"],
    goals: ["New listeners", "Guest promotion", "Consistent presence between episodes"],
    approach: [
      { title: "Moment mining", body: "Editors and clippers find the moments that stand on their own and hook in the first seconds." },
      { title: "Many angles", body: "The same episode can be cut many different ways, from many different hooks." },
      { title: "Captioned for the feed", body: "Subtitles and on-screen text are added so clips work with the sound off." },
    ],
    recommended: [
      { model: "creative-clipping", why: "Clippers mine your episodes for many different moments and hooks." },
      { model: "reposting", why: "If your show has a defined clip style you want kept exactly." },
    ],
  },
  {
    slug: "creators",
    title: "YouTubers & creators",
    short: "Repurpose existing videos and expand reach beyond your primary platform.",
    headline: "Your back catalogue is a short-form library.",
    body: "Long-form videos you've already made can keep working. We repurpose them into short-form content and spread it across Reels, TikTok and Shorts, reaching viewers who'd never find your channel otherwise.",
    source: ["Long-form uploads", "Streams and VODs", "Vlogs", "Collaborations"],
    goals: ["Channel growth", "Cross-platform reach", "More life from existing videos"],
    approach: [
      { title: "Native to each platform", body: "Edits are paced and captioned for the feed they're going to." },
      { title: "Volume from one upload", body: "One long video becomes many short pieces." },
      { title: "Your style, protected", body: "Set guidelines on what's on and off limits." },
    ],
    recommended: [
      { model: "creative-clipping", why: "The fastest way to turn a large library into many varied clips." },
      { model: "end-to-end", why: "If you'd rather hand over the whole process." },
    ],
  },
  {
    slug: "ai-startups-saas",
    title: "AI startups & SaaS",
    short: "Generate awareness, promote products and build an audience with short-form.",
    headline: "Make your product the thing people scroll past twice.",
    body: "Technology products are easier to understand when people can see them. We turn launch videos, walkthroughs and founder content into short-form clips and distribute them where your future users spend their time.",
    source: ["Launch videos", "Product walkthroughs", "Founder talks and interviews", "Demos and screen recordings"],
    goals: ["Launch awareness", "Product education", "Building an audience early"],
    approach: [
      { title: "Show, don't tell", body: "Short demos and use cases that make the product click in seconds." },
      { title: "Test the message", body: "Different hooks reveal which angle on your product lands." },
      { title: "Guidelines for accuracy", body: "Briefs keep product claims and messaging correct." },
    ],
    recommended: [
      { model: "creative-clipping", why: "Lets the network test many angles on your product story." },
      { model: "end-to-end", why: "If you need clips produced from scratch and a campaign run for you." },
    ],
  },
  {
    slug: "artists-musicians",
    title: "Artists & musicians",
    short: "Promote releases, music videos and upcoming projects with short-form campaigns.",
    headline: "Make release week impossible to miss.",
    body: "Short-form is where songs get discovered. We distribute your music video moments, studio clips and live takes across the network around a release, so the track keeps showing up in feeds.",
    source: ["Music videos", "Studio sessions", "Live performances", "Teasers and snippets"],
    goals: ["Release promotion", "Song discovery", "Keeping momentum after launch"],
    approach: [
      { title: "Timed to the release", body: "Campaigns can be planned around a release date." },
      { title: "Official assets", body: "Approved clips keep artwork, audio and messaging consistent." },
      { title: "Wide distribution", body: "Many pages posting at once puts the song in front of many audiences." },
    ],
    recommended: [
      { model: "reposting", why: "Distributes approved, official clips exactly as your team made them." },
      { model: "creative-clipping", why: "Lets clippers create their own edits around the track." },
    ],
  },
  {
    slug: "personal-brands",
    title: "Personal brands",
    short: "Founders, coaches and public personalities building presence across platforms.",
    headline: "Be seen by the people who should know your name.",
    body: "Talks, interviews and educational content carry your ideas. We clip them into short-form and distribute them across the network, building presence on the platforms where your audience is.",
    source: ["Talks and keynotes", "Interviews and podcasts", "Educational videos", "Live sessions"],
    goals: ["Audience growth", "Authority in your space", "Consistent presence"],
    approach: [
      { title: "Your voice, clipped well", body: "The strongest ideas, cut into clips that stand on their own." },
      { title: "Guidelines you set", body: "Control topics, tone and what gets published." },
      { title: "Consistent presence", body: "A steady flow of clips across multiple platforms." },
    ],
    recommended: [
      { model: "end-to-end", why: "We handle clipping and distribution so you can keep creating." },
      { model: "creative-clipping", why: "Many editors finding many angles in your content." },
    ],
  },
];

export const getSolution = (slug: string) => solutions.find((s) => s.slug === slug);
