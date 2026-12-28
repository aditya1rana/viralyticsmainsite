export type Faq = {
  q: string;
  a: string;
  /** Where to read more, shown under the answer. */
  link?: { href: string; label: string };
};

export const homeFaq: Faq[] = [
  {
    q: "What does Viralytics actually do?",
    a: "Viralytics is a clipping agency. We turn long-form content such as podcasts, interviews, YouTube videos and raw footage into short-form clips, then distribute them through a network of 1,000+ clippers across Instagram Reels, TikTok and YouTube Shorts, plus X where a campaign needs it.",
  },
  {
    q: "What's the difference between reposting and creative clipping?",
    a: "In a reposting campaign, clippers publish edits that you have already approved, exactly as supplied, so your brand identity stays consistent. In a creative clipping campaign, clippers get your source footage and cut their own edits within your guidelines, which gives you many more creative angles. End-to-end campaigns let us run the whole process for you.",
  },
  {
    q: "Are the clips posted on my own accounts?",
    a: "No. Clips are published on our clippers' own pages. That's what puts your content in front of audiences beyond your existing followers. Your own channels stay yours.",
  },
  {
    q: "How much does a campaign cost?",
    a: "Every campaign is scoped individually. Budgets, CPM rates, minimum view requirements, maximum payouts and eligibility rules depend on the campaign model, platforms and goals. Book a strategy call and we'll walk you through what fits.",
    link: { href: "/guides/clipping-campaign-cost", label: "Typical rates and a budget calculator" },
  },
  {
    q: "Do you guarantee views or virality?",
    a: "No, and you should be careful with anyone who does. We structure campaigns around measurable distribution and verified eligible views, and we optimize as results come in, but nobody can honestly guarantee how an audience will respond.",
  },
  {
    q: "How is performance tracked?",
    a: "Depending on the campaign, we track published video submissions, platform distribution, eligible views and engagement. Some campaigns are priced on a CPM basis, where compensation is calculated against verified eligible views. The metrics and reporting are agreed before launch.",
  },
  {
    q: "What content works best?",
    a: "Anything with strong moments: podcasts, interviews, streams, talks, product demos, music videos and educational content. The more source material the network has, the more angles it can test.",
  },
  {
    q: "I'm a clipper. How do I join?",
    a: "Join our Discord. Campaigns, briefs and updates are shared there, and each campaign sets out its own rules and payout terms.",
    link: { href: "/guides/get-paid-to-clip-videos", label: "How to get paid to clip videos" },
  },
];

/** Questions on the clipper home page (www). */
export const earnFaq: Faq[] = [
  { q: "Who can join?", a: "Anyone in the Viralytics Discord. Some campaigns ask for connected accounts, a minimum follower count or a certain niche; the brief says so up front." },
  { q: "How is my pay worked out?", a: "Each campaign sets a rate, usually per 1,000 views. Approved views on your clips are multiplied by that rate. Budgets are shared, so when a campaign's budget runs out it stops paying for new views. Views only count while a campaign is live: once it's paused or ended, views your clips get after that aren't paid." },
  { q: "Do I need a big following?", a: "Not for every campaign. Some are open to everyone; others ask for a minimum follower count or certain platforms. Each brief says so." },
  { q: "How much can I earn?", a: "It depends on the campaign. Payout rates, minimum view requirements, maximum payouts and eligibility rules are set per campaign and shared in the brief. We don't publish a universal rate.", link: { href: "/guides/get-paid-to-clip-videos", label: "What clips really pay" } },
  { q: "Which platforms can I post on?", a: "Mainly Instagram Reels, TikTok and YouTube Shorts, plus X on some campaigns. Each campaign lists its eligible platforms." },
  { q: "What's the difference between reposting and creative campaigns?", a: "In a reposting campaign you post approved edits exactly as supplied. In a creative campaign you get source footage and make your own edits within the guidelines." },
  { q: "Why do I need a code in my bio?", a: "It proves the page is yours, so nobody can submit your videos. Once your account shows as verified you can take the code out of your bio." },
  { q: "My Instagram account can't be found.", a: "Instagram only lets us read Creator and Business accounts. Switching is free: Settings, Account type and tools, Switch to professional account." },
  { q: "When do I get paid?", a: "Payouts are sent by the Viralytics team after a campaign's review window. You can follow every payout in your dashboard." },
];
