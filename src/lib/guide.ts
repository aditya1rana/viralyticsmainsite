// Copy for the first-visit walkthrough and the clipper guide page. One source so they never disagree.

export type GuideStep = { title: string; body: string; href: string; cta: string };

export const GUIDE_STEPS: GuideStep[] = [
  {
    title: "Connect the accounts you post from",
    body: "Type your handle and we give you a short code. Put it anywhere in your bio, press verify, and the account is yours on Viralytics. You can take the code out afterwards.",
    href: "/app/accounts",
    cta: "Connect an account",
  },
  {
    title: "Pick a campaign and join it",
    body: "Every campaign shows its rate, budget left and who can join. Some approve your accounts instantly, others are checked by the team first. Once you're in, the rules, hashtags and leaderboard open up.",
    href: "/app/discover",
    cta: "Browse campaigns",
  },
  {
    title: "Post the clip, then submit the link",
    body: "Post on one of your joined accounts first. Then press Submit a clip on the campaign and paste the link. That page also shows all your clips, views and earnings in the campaign, only to you.",
    href: "/app/campaigns",
    cta: "Open my campaigns",
  },
  {
    title: "Get paid for approved views",
    body: "The team reviews each clip. Approved views earn the campaign's rate until the budget runs out. Your earnings page shows what you've made and what's been paid.",
    href: "/app/payouts",
    cta: "See earnings",
  },
];

export type GuideSection = { id: string; title: string; points: string[] };

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "earnings",
    title: "How earnings work",
    points: [
      "Most campaigns pay per 1,000 approved views (the rate on the card). Some also pay a fixed amount per approved clip.",
      "Only approved clips count. Views on pending or rejected clips don't earn anything.",
      "A campaign can set a minimum number of views before a clip pays, and a most it will pay per clip or per clipper. Both are shown on the campaign page.",
      "When a campaign's budget is used up it stops paying for new views, so the earliest good clips earn the most.",
      "Amounts on your dashboard are estimates. The team confirms each payout.",
    ],
  },
  {
    id: "accounts",
    title: "Connecting accounts",
    points: [
      "Instagram, TikTok and YouTube can be connected. Each account can belong to one clipper only.",
      "The bio code lasts 48 hours. If it expires, start again and you'll get a new one.",
      "After verifying, set the account's niche and audience. Some campaigns only accept certain niches or audiences.",
      "Follower counts are read when you verify. Press refresh on the account to update them.",
    ],
  },
  {
    id: "joining",
    title: "Joining campaigns",
    points: [
      "Campaigns that need accounts ask you to pick which of yours you'll post from, up to 10 per campaign.",
      "Instant campaigns approve eligible accounts straight away. Reviewed campaigns are checked by the team, usually within a day.",
      "An account can be ineligible because of its platform, follower count, niche or audience. The reason is shown next to it.",
      "You can add more accounts to a campaign later without re-applying for the ones already approved.",
      "Posting instructions, rules, hashtags and the campaign leaderboard open once you've joined. Before that you see the brief, the pay and who can join.",
      "Your clips, views and earnings are private. Other clippers only see your name and approved views on a leaderboard.",
    ],
  },
  {
    id: "clips",
    title: "What makes a clip get approved",
    points: [
      "Follow the brief and the rules on the campaign page. Use the hashtags it lists.",
      "Post from an approved account in that campaign. Clips from other accounts are rejected.",
      "No reposts of someone else's clip, no bought views, no engagement pods. These get accounts removed.",
      "Keep the video up. Deleted or private clips can't be paid.",
      "Submit soon after posting so your views are counted while the budget is open.",
    ],
  },
  {
    id: "payouts",
    title: "Payouts",
    points: [
      "The team pays approved earnings in batches. Each payout shows on your earnings page with its status.",
      "Make sure your payment details are set up in the Discord so payouts aren't held up.",
      "If a number looks wrong, open a ticket in the Discord with the clip's id. It's shown on every clip.",
    ],
  },
];
