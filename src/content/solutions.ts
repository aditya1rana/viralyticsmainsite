import type { CampaignModel } from "./campaigns";
import type { Faq } from "./faq";

export type Solution = {
  slug: string;
  title: string;
  /** The same people inside a sentence: "How we work with …". */
  who: string;
  /** Title and description in search results. */
  seo: { title: string; description: string };
  short: string;
  headline: string;
  body: string;
  source: string[];
  goals: string[];
  approach: { title: string; body: string }[];
  recommended: { model: CampaignModel["slug"]; why: string }[];
  faq: Faq[];
  /** Slugs from `guides.tsx`. */
  guides: string[];
};

export const solutions: Solution[] = [
  {
    slug: "brands",
    title: "Brands & businesses",
    who: "brands and businesses",
    seo: {
      title: "Clipping agency for brands",
      description: "Put your product and launch videos in front of people who don't follow you. 1,000+ clippers post on-brand clips on TikTok, Reels and Shorts.",
    },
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
    faq: [
      { q: "Can a clip go live without our approval?", a: "Not in a reposting campaign: you approve every edit, and clippers post it exactly as supplied. In creative clipping you approve the guidelines, clippers make their own edits, and each submission is reviewed against those guidelines." },
      { q: "What happens if a clipper breaks our rules?", a: "That clip doesn't count towards the campaign, and the clipper can be removed from it. Tell us what's off limits before launch, so it's in the brief from the first day." },
      { q: "Will clipping bring us sales?", a: "It's strongest at making people see and remember you, and it's hard to trace one sale to one clip. If you need direct sales by a date, run ads alongside it. Compare searches for your name and direct visits before and after." },
      { q: "Are the posts marked as paid?", a: "The campaign brief includes the disclosure clippers should use, such as the platform's paid-partnership label or a clear #ad." },
    ],
    guides: ["clipping-vs-influencer-marketing", "clipping-campaign-cost", "how-to-choose-a-clipping-agency"],
  },
  {
    slug: "podcasters",
    title: "Podcasters",
    who: "podcasters",
    seo: {
      title: "Podcast clipping agency",
      description: "We cut your episodes into short clips, and 1,000+ clippers post them on their own TikTok, Reels and Shorts pages, so new listeners find the show.",
    },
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
    faq: [
      { q: "How many clips can you get from one episode?", a: "It depends on the conversation, not the length. A lively hour can hold a dozen moments that stand on their own, and several clippers can cut the same moment in different ways." },
      { q: "Do we keep control of what gets clipped?", a: "Yes. You say which topics, names and moments are off limits. If your show has a set clip style, a reposting campaign publishes only edits you've approved." },
      { q: "What do we need to send?", a: "Links to full episodes, ideally on video and in the highest quality you have, plus your guidelines. Check that guests have agreed to clips being posted by others." },
    ],
    guides: ["podcast-clipping", "clipping-campaign-cost", "what-is-a-clipping-agency"],
  },
  {
    slug: "creators",
    title: "YouTubers & creators",
    who: "YouTubers and creators",
    seo: {
      title: "YouTube clipping agency for creators",
      description: "Your old videos can keep finding new viewers. We turn long uploads and streams into short clips that 1,000+ clippers post on their own pages.",
    },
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
    faq: [
      { q: "Won't clips take views away from my channel?", a: "They go to people who mostly weren't going to open a full video from someone they don't know yet. Put your name or channel on the clip, so anyone who likes it can find the rest." },
      { q: "What if my videos have Content ID claims?", a: "Tell us before launch. If your videos or music are registered with Content ID, clippers' posts can be blocked or claimed, and that needs sorting out first." },
      { q: "Can I use streams and old uploads?", a: "Yes. Long uploads, streams, VODs, vlogs and collaborations all work, as long as you own them or have permission to share them." },
    ],
    guides: ["what-is-a-clipping-agency", "clipping-campaign-cost", "how-to-choose-a-clipping-agency"],
  },
  {
    slug: "ai-startups-saas",
    title: "AI startups & SaaS",
    who: "AI startups and SaaS",
    seo: {
      title: "Clipping for AI startups and SaaS",
      description: "Turn launch videos, demos and founder interviews into short clips, posted by 1,000+ clippers where your future users already scroll.",
    },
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
    faq: [
      { q: "We only have screen recordings. Is that enough?", a: "It can be. Demos work when the result is visible in the first seconds. Footage of a person using the product, or a founder explaining the problem, gives clippers more to work with." },
      { q: "How do you stop clippers making wrong claims about our product?", a: "The brief says what can and can't be claimed, and submissions are reviewed against it. For the tightest control, choose a reposting campaign, where only edits you've approved go out." },
      { q: "Have you done this for an app before?", a: "Yes. For a health app, 183 clippers uploaded 367 clips to YouTube Shorts and Instagram Reels and reached 1.5M views between 10 November and 7 December 2026." },
    ],
    guides: ["clipping-vs-influencer-marketing", "clipping-campaign-cost", "how-to-choose-a-clipping-agency"],
  },
  {
    slug: "artists-musicians",
    title: "Artists & musicians",
    who: "artists and musicians",
    seo: {
      title: "Music clipping agency for artists",
      description: "Keep your song in feeds around release week. 1,000+ clippers post music video moments, studio clips and live takes on TikTok, Reels and Shorts.",
    },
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
    faq: [
      { q: "Can clippers use the official sound?", a: "Yes, and they should where the platform has it. Send us the link to the official sound and we'll put it in the brief, so posts point back to the song." },
      { q: "When should a campaign start?", a: "Plan it before release day. Clips, approvals and the brief need to be ready so posts can go out while the release is new." },
      { q: "What do we need the rights to?", a: "The recording, the song and the video. If a label or distributor controls any of them, get their approval first, because claims can take clippers' posts down." },
    ],
    guides: ["clipping-campaign-cost", "what-is-a-clipping-agency", "clipping-vs-influencer-marketing"],
  },
  {
    slug: "personal-brands",
    title: "Personal brands",
    who: "personal brands",
    seo: {
      title: "Clipping for personal brands and founders",
      description: "Your talks, interviews and podcasts, cut into short clips and posted by 1,000+ clippers, so the right people keep seeing your face and ideas.",
    },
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
    faq: [
      { q: "Has this worked for one person before?", a: "For comedian Zarna Garg, 300+ clippers uploaded 1,563 clips to Instagram Reels and reached more than 15 million views between August and December 2026." },
      { q: "I don't have much footage. Can I still start?", a: "Yes, if what you have is strong. One good interview or talk can give several clips. We'll look at it with you before you commit to a budget." },
      { q: "Can I stop clips that take me out of context?", a: "You set what's off limits, and submissions are reviewed against it. If that worries you, choose a reposting campaign, where only edits you've approved are posted." },
    ],
    guides: ["podcast-clipping", "what-is-a-clipping-agency", "clipping-campaign-cost"],
  },
];

export const getSolution = (slug: string) => solutions.find((s) => s.slug === slug);
