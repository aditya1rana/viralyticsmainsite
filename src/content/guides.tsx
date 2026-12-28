import Link from "next/link";
import type { ReactNode } from "react";
import type { Faq } from "@/content/faq";
import { CampaignCalculator } from "@/components/guides/CampaignCalculator";
import { site } from "@/lib/site";

export type GuideSection = { id: string; title: string; body: ReactNode };
export type Guide = {
  slug: string;
  /** Who it's for: decides which way the guide sends people at the end. */
  side: "brands" | "clippers";
  title: string;
  /** Shown in search results and browser tabs. Keep under about 47 characters. */
  seoTitle: string;
  /** Shown in search results. Keep under about 155 characters. */
  description: string;
  /** The thought the reader already has, which the guide puts into words. For us when editing; never shown. */
  thought: string;
  /** The answer to the title, in two or three sentences that make sense on their own. */
  answer: string;
  sections: GuideSection[];
  faq: Faq[];
  sources?: { label: string; href: string }[];
  /** Pages to read next. */
  related: { label: string; href: string }[];
  published: string;
  updated: string;
};

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

/**
 * Our own published campaigns, side by side. Per-clip and per-clipper figures are those totals divided
 * (15,000,000 / 1,563 and 1,500,000 / 367), so change them together with `caseStudies.ts`.
 */
const OurNumbers = () => (
  <div className="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Campaign</th>
          <th>Clippers</th>
          <th>Clips</th>
          <th>Views</th>
          <th>Average per clip</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <Link href="/case-studies/zarna-garg">Zarna Garg</Link>, comedian. Reels, Aug to Dec 2026
          </td>
          <td>300+</td>
          <td>1,563</td>
          <td>15M+</td>
          <td>About 9,600</td>
        </tr>
        <tr>
          <td>
            <Link href="/case-studies/health-app">A health app</Link>. Shorts and Reels, Nov to Dec 2026
          </td>
          <td>183</td>
          <td>367</td>
          <td>1.5M</td>
          <td>About 4,100</td>
        </tr>
      </tbody>
    </table>
  </div>
);

export const guides: Guide[] = [
  {
    slug: "what-is-a-clipping-agency",
    side: "brands",
    title: "What is a clipping agency?",
    seoTitle: "What is a clipping agency? How it works",
    description: "A clipping agency gets your videos cut into short clips and posted by many creators on their own pages. What it does, what it doesn't, and real numbers.",
    thought: "I make good videos, and the same few followers are the only people who ever see them.",
    answer: `A clipping agency turns long videos into short clips and gets them posted by many independent creators, called clippers, on their own TikTok, Instagram Reels and YouTube Shorts pages. You supply the footage and the rules. The agency runs the clippers, checks the clips and the views, and reports back. Viralytics is a clipping agency with a network of ${site.clippersLabel} clippers.`,
    sections: [
      {
        id: "why",
        title: "Your video isn't the problem. Where it stops is.",
        body: (
          <>
            <p>
              You post something good. The people who already follow you like it. Then it&apos;s over. Nothing was wrong
              with the video. It went out once, from one page, mostly to people who already knew you.
            </p>
            <p>
              Clipping changes how many times it gets a chance. The same hour of footage becomes many short clips, and
              each one goes out from a different page with a different audience. A clip that goes nowhere on one page can
              do well on another.
            </p>
          </>
        ),
      },
      {
        id: "how",
        title: "How a clipping agency works",
        body: (
          <ol>
            <li>You share source footage: a podcast, a stream, an interview, a launch video.</li>
            <li>You agree the rules: platforms, what&apos;s off limits, required tags, how it&apos;s disclosed.</li>
            <li>You agree the money: a budget, a rate per 1,000 views, a minimum and a maximum per clip.</li>
            <li>Clippers cut the clips, or post ones you&apos;ve already approved, on their own pages.</li>
            <li>Each posted clip is submitted, checked against the brief, and its views are tracked.</li>
            <li>You get a report on what was posted and what it did.</li>
          </ol>
        ),
      },
      {
        id: "compare",
        title: "Agency, editor, influencer or software?",
        body: (
          <>
            <p>They sound alike and do different jobs. The quickest way to tell them apart is to ask who posts the clip.</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th />
                    <th>What you get</th>
                    <th>Who posts it</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Clipping agency</td>
                    <td>Clips, plus the people who post them, plus checking and reporting</td>
                    <td>Many clippers, on their own pages</td>
                  </tr>
                  <tr>
                    <td>Video editor</td>
                    <td>Finished clips</td>
                    <td>You</td>
                  </tr>
                  <tr>
                    <td>Clip-making software</td>
                    <td>Automatic cuts from your file</td>
                    <td>You</td>
                  </tr>
                  <tr>
                    <td>Clipping marketplace</td>
                    <td>A place to list a campaign, which you run yourself</td>
                    <td>Clippers who pick it up</td>
                  </tr>
                  <tr>
                    <td>Influencer</td>
                    <td>One creator&apos;s own post about you</td>
                    <td>That creator</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              If clips sitting in a folder are your problem, you need distribution. If you have pages that perform but
              nobody to cut the videos, an editor is cheaper.
            </p>
          </>
        ),
      },
      {
        id: "control",
        title: "How much control you keep",
        body: (
          <ul>
            <li>
              <Link href="/campaigns/reposting">Reposting</Link>: you approve every edit, and clippers post it exactly as supplied.
            </li>
            <li>
              <Link href="/campaigns/creative-clipping">Creative clipping</Link>: clippers cut their own versions inside your guidelines.
            </li>
            <li>
              <Link href="/campaigns/end-to-end">End-to-end</Link>: the agency collects the footage, makes the clips and runs everything.
            </li>
          </ul>
        ),
      },
      {
        id: "results",
        title: "What to expect, from our own campaigns",
        body: (
          <>
            <OurNumbers />
            <p>
              Look at the last column. The average clip did thousands of views, not millions. The totals come from many
              clips adding up, so plan for volume and treat a breakout as a bonus. Nobody can honestly promise you one.
            </p>
          </>
        ),
      },
      {
        id: "not-for",
        title: "When clipping is the wrong choice",
        body: (
          <ul>
            <li>You need guaranteed sales by a date. Clipping builds awareness, and it&apos;s hard to trace one sale to one clip.</li>
            <li>You have no footage with a strong moment in it: an opinion, a story, a reaction, a result.</li>
            <li>Your content can&apos;t be posted by other people, for legal or privacy reasons.</li>
          </ul>
        ),
      },
    ],
    faq: [
      { q: "Do the clips go on my own accounts?", a: "No. Clippers post them on their own pages, which is what puts them in front of people who don't follow you. Your own channels stay yours." },
      { q: "How is a clipping agency paid?", a: "Usually from a campaign budget with a rate per 1,000 views, with a minimum and a maximum per clip. Agencies may add a management fee, so ask for the full cost and not only the rate.", link: { href: "/guides/clipping-campaign-cost", label: "What a campaign costs" } },
      { q: "Is clipping legal?", a: "Yes, when the owner of the footage has given permission and paid posts are disclosed. In a campaign the brand supplies the footage and the brief says how to disclose it. Cutting up someone's video without permission is a different thing." },
      { q: "What does a clipper do?", a: "A clipper finds the strongest moments in a long video, edits them into short vertical clips, posts them on their own pages and is paid for the approved views." },
    ],
    related: [
      { label: "What a clipping campaign costs", href: "/guides/clipping-campaign-cost" },
      { label: "How to choose a clipping agency", href: "/guides/how-to-choose-a-clipping-agency" },
      { label: "Clipping vs influencer marketing", href: "/guides/clipping-vs-influencer-marketing" },
    ],
    published: "2026-12-28",
    updated: "2026-12-28",
  },
  {
    slug: "clipping-campaign-cost",
    side: "brands",
    title: "How much does a clipping campaign cost?",
    seoTitle: "Clipping campaign cost: rates and calculator",
    description: "Clipping is priced per 1,000 views, with published rates mostly from $1 to $5. See real rates, work out your budget and learn what changes the price.",
    thought: "Every agency says 'book a call' and nobody will just tell me roughly what this costs.",
    answer: "Clipping campaigns are usually priced per 1,000 views. Published rates mostly run from about $1 to $5 per 1,000 views paid to clippers, so one million paid views costs roughly $1,000 to $5,000, before any agency or platform fee. The rules around the rate, such as minimum views and the cap per clip, decide what you really pay.",
    sections: [
      {
        id: "rates",
        title: "What others publish",
        body: (
          <>
            <p>
              You came for a number, so here are the ones we could find with a source behind them. They&apos;re other
              companies&apos; figures, not our price list.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Per 1,000 views</th>
                    <th>What it measures</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <A href="https://digiday.com/media/wtf-is-clipping/">Digiday</A>, May 2025
                    </td>
                    <td>$1 to $5</td>
                    <td>What clippers are typically paid, up to a set maximum</td>
                  </tr>
                  <tr>
                    <td>
                      <A href="https://contentrewards.com/articles/clipping-campaign-benchmarks">Content Rewards</A>, 25 Nov 2026
                    </td>
                    <td>$1.23</td>
                    <td>Middle listed rate of 712 live campaigns on its marketplace, before its fee</td>
                  </tr>
                  <tr>
                    <td>
                      <A href="https://findclout.com/blog/clipping-cpm-benchmarks-2026">FindClout</A>, Aug 2026
                    </td>
                    <td>$2.50 to $4.00</td>
                    <td>Its estimate for a managed agency, worked out from one agency&apos;s example</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>Content Rewards and FindClout sell clipping themselves, so read their numbers with that in mind.</p>
          </>
        ),
      },
      {
        id: "calculator",
        title: "Work out a budget",
        body: (
          <>
            <p>Set the views you want and a rate. The clips figure uses the averages from two of our own campaigns.</p>
            <CampaignCalculator />
          </>
        ),
      },
      {
        id: "what-changes-it",
        title: "What makes it cost more or less",
        body: (
          <ul>
            <li>
              <strong>The rate.</strong> A higher rate brings more clippers and better ones. Too low, and few people pick the campaign up.
            </li>
            <li>
              <strong>The minimum.</strong> Clips under a set number of views aren&apos;t paid. You keep those views for free.
            </li>
            <li>
              <strong>The cap.</strong> Once a clip reaches its maximum payout, any views after that cost nothing.
            </li>
            <li>
              <strong>The work.</strong> Posting clips you already have costs less than having the clips made for you.
            </li>
            <li>
              <strong>The rules.</strong> Asking for certain countries, niches or follower counts leaves fewer clippers, so rates rise.
            </li>
          </ul>
        ),
      },
      {
        id: "hidden",
        title: "The question that finds the hidden cost",
        body: (
          <>
            <p>
              A rate on its own tells you what a clipper earns. It doesn&apos;t tell you what you pay. Ask one thing:{" "}
              <strong>&ldquo;If my budget is $10,000, how much of it reaches clippers, and what happens to what isn&apos;t spent?&rdquo;</strong>
            </p>
            <p>Then ask which views count. A clip with 50,000 views that broke the brief shouldn&apos;t cost you anything.</p>
          </>
        ),
      },
      {
        id: "our-price",
        title: "What we charge",
        body: (
          <p>
            We quote each campaign on its own, because the model, the platforms and the rules change the price. You agree
            the budget, the rate, the minimum and the cap before launch, and views that can&apos;t be verified don&apos;t
            count. <Link href="/contact">Tell us your footage, platforms and budget</Link> and we&apos;ll tell you what
            fits.
          </p>
        ),
      },
    ],
    faq: [
      { q: "How much do one million views cost with clipping?", a: "At $1 per 1,000 views, one million paid views cost $1,000. At $5 they cost $5,000. Agency or platform fees come on top. Views under the minimum or over the cap aren't paid, so the real cost per 1,000 views is often lower than the rate." },
      { q: "What is CPM in clipping?", a: "CPM means cost per 1,000 views. In clipping it usually means what a clipper is paid for every 1,000 approved views on their clip." },
      { q: "Is clipping cheaper than paid ads?", a: "The price per 1,000 views is often lower, but you're buying something different. Ads let you choose exactly who sees them and send people to a link. Clips show up as ordinary posts and work better for being remembered than for a direct sale." },
      { q: "What happens to budget that isn't used?", a: "That depends on the agency, so ask before you sign. It should be written down along with the rate, the minimum and the cap." },
    ],
    sources: [
      { label: "Digiday: WTF is clipping?, May 2025", href: "https://digiday.com/media/wtf-is-clipping/" },
      { label: "Content Rewards: clipping campaign benchmarks, 25 November 2026", href: "https://contentrewards.com/articles/clipping-campaign-benchmarks" },
      { label: "FindClout: clipping CPM benchmarks, August 2026", href: "https://findclout.com/blog/clipping-cpm-benchmarks-2026" },
    ],
    related: [
      { label: "How views are verified", href: "/docs/view-verification" },
      { label: "How to choose a clipping agency", href: "/guides/how-to-choose-a-clipping-agency" },
      { label: "Our case studies", href: "/case-studies" },
    ],
    published: "2026-12-28",
    updated: "2026-12-28",
  },
  {
    slug: "how-to-choose-a-clipping-agency",
    side: "brands",
    title: "How to choose a clipping agency",
    seoTitle: "How to choose a clipping agency: 7 questions",
    description: "Seven questions that show whether a clipping agency's views are real, what a good answer sounds like, and how we answer each one ourselves.",
    thought: "They all show me huge view counts, and I have no way of knowing if any of it is real.",
    answer: "Choose a clipping agency by asking how it proves the views are real, not how many views it can show you. Ask who posts the clips, which views count, what you approve, what happens when a clip breaks the rules, and where unspent budget goes. Be careful with anyone who promises that a clip will go viral.",
    sections: [
      {
        id: "doubt",
        title: "A big number proves very little",
        body: (
          <p>
            Every agency site opens with a huge view count. You look at it and think: fine, but is it real, and would it
            happen for me? That&apos;s the right doubt. View counts can be bought. What&apos;s hard to fake is a clear
            answer about how they&apos;re checked.
          </p>
        ),
      },
      {
        id: "seven-questions",
        title: "Seven questions, and how we answer them",
        body: (
          <>
            <h3>1. Who posts the clips?</h3>
            <p>
              You want real people with their own pages, not a handful of accounts the agency owns.{" "}
              <strong>Us:</strong> independent clippers, who prove each account is theirs before they can submit from it.
            </p>
            <h3>2. How do you check the views?</h3>
            <p>
              &ldquo;We track them&rdquo; isn&apos;t an answer. Ask what they compare the count with. <strong>Us:</strong>{" "}
              we check view counts against each platform&apos;s own analytics. <Link href="/docs/view-verification">The full process</Link>.
            </p>
            <h3>3. Which views don&apos;t count?</h3>
            <p>
              There should be a list. <strong>Us:</strong> bought or bot views, clips that break the brief, posts outside the
              campaign&apos;s platforms or dates, and anything we can&apos;t confirm.
            </p>
            <h3>4. What do I approve before it goes live?</h3>
            <p>
              <strong>Us:</strong> it&apos;s your choice. In a <Link href="/campaigns/reposting">reposting campaign</Link>{" "}
              you approve every edit. In <Link href="/campaigns/creative-clipping">creative clipping</Link> you approve the
              guidelines, and submissions are reviewed against them.
            </p>
            <h3>5. What happens when a clipper breaks the rules?</h3>
            <p>
              <strong>Us:</strong> that clip doesn&apos;t count, and the clipper can be removed from the campaign or the
              community.
            </p>
            <h3>6. How is the promotion disclosed?</h3>
            <p>
              Paid posts have to say they&apos;re paid. In the US the{" "}
              <A href="https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers">FTC</A>{" "}
              expects a disclosure people can&apos;t miss. An agency that shrugs at this is putting your name at risk.{" "}
              <strong>Us:</strong> the brief tells clippers which disclosure to use.
            </p>
            <h3>7. Can I see a campaign that wasn&apos;t your best one?</h3>
            <p>
              Anyone can show a winner. <strong>Us:</strong> here are two, including the average per clip, which is the
              number most people leave out.
            </p>
            <OurNumbers />
          </>
        ),
      },
      {
        id: "red-flags",
        title: "When to walk away",
        body: (
          <ul>
            <li>They promise a clip will go viral.</li>
            <li>They won&apos;t say how views are checked, or call it a secret.</li>
            <li>The rate is clear but the fee isn&apos;t.</li>
            <li>They can&apos;t show you a live post from a past campaign.</li>
            <li>They never ask what&apos;s off limits for your brand.</li>
          </ul>
        ),
      },
      {
        id: "send",
        title: "What to send so you get a real quote",
        body: (
          <p>
            Links to your footage, the platforms you care about, your goal, your rough budget, your dates and anything
            clippers must never say or show. With those, an agency can give you a plan instead of a pitch.{" "}
            <Link href="/contact">Send them to us here</Link>.
          </p>
        ),
      },
    ],
    faq: [
      { q: "What is the best clipping agency?", a: "The one whose answers you can check. It depends on your budget, your platforms and how much control you want. Many \"best agency\" lists are written by agencies that put themselves first, so ask each one the same seven questions and compare the answers." },
      { q: "Should I use an agency or a clipping marketplace?", a: "A marketplace suits you if you have time to write the brief, review clips and answer clippers yourself. An agency suits you if you'd rather hand that over and deal with one team." },
      { q: "Can a clipping agency guarantee views?", a: "Some sell a set number of views, and then you should ask how they're produced. Nobody can guarantee how people will react to a clip. We don't guarantee views or virality." },
    ],
    sources: [{ label: "FTC: Disclosures 101 for Social Media Influencers", href: "https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers" }],
    related: [
      { label: "What a clipping campaign costs", href: "/guides/clipping-campaign-cost" },
      { label: "How views are verified", href: "/docs/view-verification" },
      { label: "Trust center", href: "/trust" },
    ],
    published: "2026-12-28",
    updated: "2026-12-28",
  },
  {
    slug: "clipping-vs-influencer-marketing",
    side: "brands",
    title: "Clipping vs influencer marketing",
    seoTitle: "Clipping vs influencer marketing vs ads",
    description: "Influencers lend you trust, ads let you choose who sees them, clipping gives you many chances. How the three compare and when each one is worth paying for.",
    thought: "Paying one creator feels like putting the whole budget on one post and hoping.",
    answer: "With influencer marketing you pay one creator for a post to their audience. With clipping you pay many clippers for the views their clips get. Choose an influencer when you need someone's trust and their own words. Choose clipping when you already have footage and want many chances to be seen. Choose ads when you need to pick exactly who sees it and send them to a link.",
    sections: [
      {
        id: "one-shot",
        title: "The part that feels like a gamble",
        body: (
          <>
            <p>
              You agree a fee. The post goes up. Then you refresh the page and hope. If it lands, great. If it
              doesn&apos;t, the fee is gone, and you learned one thing about one post.
            </p>
            <p>
              Clipping spreads that bet. For a health app, 183 clippers posted 367 clips. That&apos;s 367 separate chances
              for something to work, and payment follows the views.
            </p>
          </>
        ),
      },
      {
        id: "compare",
        title: "Side by side",
        body: (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th />
                  <th>Clipping</th>
                  <th>Influencers</th>
                  <th>Paid ads</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>You pay for</td>
                  <td>Approved views</td>
                  <td>Usually a fee per post</td>
                  <td>Impressions or clicks</td>
                </tr>
                <tr>
                  <td>Posted by</td>
                  <td>Many clippers</td>
                  <td>One creator</td>
                  <td>Your ad account</td>
                </tr>
                <tr>
                  <td>You need</td>
                  <td>Footage worth cutting</td>
                  <td>A creator who fits</td>
                  <td>Finished ads</td>
                </tr>
                <tr>
                  <td>Strongest at</td>
                  <td>Being seen often, in many places</td>
                  <td>Trust and explanation</td>
                  <td>Choosing the audience and getting clicks</td>
                </tr>
                <tr>
                  <td>Weakest at</td>
                  <td>Tracing a sale to one clip</td>
                  <td>Spreading the risk</td>
                  <td>Feeling like a normal post</td>
                </tr>
              </tbody>
            </table>
          </div>
        ),
      },
      {
        id: "when",
        title: "Which one, when",
        body: (
          <ul>
            <li>
              <strong>You have hours of footage nobody has seen.</strong> Clipping.
            </li>
            <li>
              <strong>Your product needs explaining by someone people believe.</strong> An influencer.
            </li>
            <li>
              <strong>You need sign-ups this week, from one country.</strong> Ads.
            </li>
            <li>
              <strong>You paid an influencer and the video was good.</strong> Get the rights, then clip it. You&apos;ve
              already paid for the hard part.
            </li>
          </ul>
        ),
      },
      {
        id: "measure",
        title: "How to tell if it worked",
        body: (
          <p>
            Don&apos;t judge clipping by link clicks, because most people who see a clip never click anything. Watch what
            happens around it: searches for your name, visits that arrive directly, new followers, and people saying
            &ldquo;I keep seeing you everywhere.&rdquo; Write down where those stand before you launch, or you&apos;ll
            have nothing to compare with.
          </p>
        ),
      },
    ],
    faq: [
      { q: "Is clipping the same as influencer marketing?", a: "No. An influencer makes their own content about you for their followers. A clipper posts clips cut from your content on their own page and is paid for the views." },
      { q: "Can I use both?", a: "Yes, and it often makes sense. Agree the rights when you book the influencer, then have the best moments of that video clipped and posted by others." },
      { q: "Do clips have to be marked as ads?", a: "Paid promotion generally has to be disclosed under platform rules and advertising law, whoever posts it. A campaign brief should say exactly how." },
    ],
    related: [
      { label: "What is a clipping agency?", href: "/guides/what-is-a-clipping-agency" },
      { label: "What a clipping campaign costs", href: "/guides/clipping-campaign-cost" },
      { label: "Clipping for brands", href: "/solutions/brands" },
    ],
    published: "2026-12-28",
    updated: "2026-12-28",
  },
  {
    slug: "podcast-clipping",
    side: "brands",
    title: "Podcast clipping: how to turn one episode into many clips",
    seoTitle: "Podcast clipping: a practical guide",
    description: "How to find the moments in a podcast worth clipping, cut them so strangers keep watching, and get them seen by people who have never heard of the show.",
    thought: "The best thing my guest said is buried forty minutes in, and almost nobody will ever hear it.",
    answer: "Podcast clipping means cutting the strongest moments of an episode into short vertical videos for TikTok, Instagram Reels and YouTube Shorts. Pick moments that make sense to someone who has never heard the show, start on the most interesting sentence, add captions, and keep one idea per clip. Then post them on more pages than your own, because your own page mostly reaches people who already listen.",
    sections: [
      {
        id: "buried",
        title: "The best part is forty minutes in",
        body: (
          <p>
            You know the moment. The guest stops, thinks, and says something nobody expected. You felt it in the room. And
            you know most people will never get that far. A clip takes that moment out and puts it first.
          </p>
        ),
      },
      {
        id: "find",
        title: "Which moments to clip",
        body: (
          <>
            <p>Listen for these. They work without the rest of the episode:</p>
            <ul>
              <li>An opinion some people will disagree with.</li>
              <li>A story with an ending.</li>
              <li>A number that sounds wrong until it&apos;s explained.</li>
              <li>The two of you disagreeing.</li>
              <li>Someone laughing, or going quiet.</li>
              <li>A plain answer to a question people already ask.</li>
            </ul>
            <p>
              A quick test: send the clip to someone who has never heard the show. If they ask &ldquo;who is this and what
              are they talking about?&rdquo;, it isn&apos;t a clip yet.
            </p>
          </>
        ),
      },
      {
        id: "cut",
        title: "How to cut them",
        body: (
          <ol>
            <li>Start on the strongest sentence. Cut the &ldquo;so, um, that&apos;s a great question.&rdquo;</li>
            <li>Keep one idea. If there are two, you have two clips.</li>
            <li>Fill the vertical frame with whoever is speaking, and show the other person&apos;s reaction.</li>
            <li>Add captions, because plenty of people watch with the sound off.</li>
            <li>End when the point lands. Don&apos;t let it trail off.</li>
            <li>Put the show&apos;s name on screen, so people who like it can find it.</li>
          </ol>
        ),
      },
      {
        id: "length",
        title: "How long a clip should be",
        body: (
          <p>
            As long as the moment needs and no longer. YouTube Shorts can run{" "}
            <A href="https://support.google.com/youtube/answer/10059070?hl=en">up to three minutes</A>, so a full story
            fits, but every extra second has to earn its place.
          </p>
        ),
      },
      {
        id: "post",
        title: "Where to post them",
        body: (
          <>
            <p>
              On your own pages, always. But those mostly reach people who already know the show. New listeners are
              watching other pages. That&apos;s what clippers are for: they post your clips on pages with audiences of
              their own.
            </p>
            <p>
              When clippers cut the clips themselves, you also find out what you didn&apos;t know was good. Different
              people hear different moments in the same hour. For comedian{" "}
              <Link href="/case-studies/zarna-garg">Zarna Garg</Link>, 300+ clippers posted 1,563 clips on Instagram Reels
              and reached more than 15 million views.
            </p>
          </>
        ),
      },
      {
        id: "before",
        title: "Sort these out first",
        body: (
          <ul>
            <li>Tell guests their words may be clipped and posted by others, and get a yes.</li>
            <li>Check the music. A licence for the podcast may not cover clips on other people&apos;s pages.</li>
            <li>List what&apos;s off limits: topics, names, moments you&apos;d rather leave in the episode.</li>
            <li>Record video from now on. You can&apos;t add it later.</li>
          </ul>
        ),
      },
    ],
    faq: [
      { q: "How many clips can you get from one podcast episode?", a: "It depends on the conversation, not the length. A lively hour can hold a dozen moments that stand on their own, and a flat one might hold two. In creative clipping, several clippers can also cut the same moment in different ways." },
      { q: "Do podcast clips bring new listeners?", a: "They can put the show in front of people who have never heard of it. Most viewers won't switch to a full episode straight away, so put the show's name in the clip and judge it over weeks, not by the first post." },
      { q: "Can I just use AI to clip my podcast?", a: "Software is fast at cutting and captioning. It's weaker at knowing which moment matters, and it doesn't get the clip seen. If you have editors and pages that perform, software may be all you need." },
    ],
    sources: [{ label: "YouTube Help: Shorts of up to three minutes", href: "https://support.google.com/youtube/answer/10059070?hl=en" }],
    related: [
      { label: "Podcast clipping with Viralytics", href: "/solutions/podcasters" },
      { label: "Creative clipping campaigns", href: "/campaigns/creative-clipping" },
      { label: "Preparing your footage", href: "/docs/content-requirements" },
    ],
    published: "2026-12-28",
    updated: "2026-12-28",
  },
  {
    slug: "get-paid-to-clip-videos",
    side: "clippers",
    title: "How to get paid to clip videos",
    seoTitle: "How to get paid to clip videos in 2026",
    description: "Post short clips on your own TikTok, Reels or Shorts pages and get paid per 1,000 views. How to start, what clips pay, and how to spot a scam.",
    thought: "I already spend hours watching and editing these videos, and somebody is getting paid for it. Why not me?",
    answer: "To get paid to clip videos, join a clipping campaign, post short clips from the footage it gives you on your own TikTok, Instagram Reels or YouTube Shorts page, and submit the link. You're paid a set rate for every 1,000 approved views. Joining should be free. On Viralytics you sign in with Discord or Google, verify your account and pick a campaign.",
    sections: [
      {
        id: "already",
        title: "You're already doing the hard part",
        body: (
          <p>
            You can tell in two seconds whether a clip will work. You know which sound is everywhere this week and which
            hook is worn out. You learned that from hours of watching. Brands need exactly that, and a campaign is how
            they pay for it.
          </p>
        ),
      },
      {
        id: "start",
        title: "How to start",
        body: (
          <ol>
            <li>
              <strong>Sign in.</strong> On <Link href="/earn">Viralytics Earn</Link> that&apos;s with Discord or Google, and it&apos;s free.
            </li>
            <li>
              <strong>Connect your page.</strong> You put a short code in your bio for a moment to prove it&apos;s yours. Nobody needs your password.
            </li>
            <li>
              <strong>Pick one campaign and read the whole brief.</strong> It says which platforms count, what to include and what&apos;s banned.
            </li>
            <li>
              <strong>Post, then submit the link.</strong> Do it while the campaign is live, because views only count while it is.
            </li>
            <li>
              <strong>Get paid.</strong> Approved views are paid at the campaign&apos;s rate after its review window.
            </li>
          </ol>
        ),
      },
      {
        id: "pay",
        title: "What it pays",
        body: (
          <>
            <p>
              The sum is simple: approved views, divided by 1,000, times the rate. A clip with 25,000 approved views at
              $1.50 pays $37.50. In May 2025 Digiday put typical rates{" "}
              <A href="https://digiday.com/media/wtf-is-clipping/">between $1 and $5 per 1,000 views</A>. Each of our
              campaigns sets its own.
            </p>
            <p>
              Now the honest part. Most clips don&apos;t blow up. Across two of our campaigns the average clip got about
              4,100 views in one and 9,600 in the other. People who earn steadily post often and learn from what worked.{" "}
              <Link href="/earn#pay">Try your own numbers</Link>.
            </p>
          </>
        ),
      },
      {
        id: "not-paid",
        title: "Why clips don't get paid",
        body: (
          <ul>
            <li>The clip missed something in the brief: a tag, a disclosure, a banned topic.</li>
            <li>It went on a platform the campaign doesn&apos;t cover.</li>
            <li>It stayed under the minimum views.</li>
            <li>The budget ran out, or the campaign ended, before the views came in.</li>
            <li>The views were bought. That also gets you removed.</li>
          </ul>
        ),
      },
      {
        id: "scams",
        title: "How to spot a scam",
        body: (
          <ul>
            <li>You have to pay to join, or buy a course to &ldquo;unlock&rdquo; campaigns.</li>
            <li>They ask for your password or a login code. No campaign needs either.</li>
            <li>There&apos;s no written rate, minimum or end date.</li>
            <li>They tell you to clip videos without saying who gave permission.</li>
            <li>They promise you a certain income.</li>
          </ul>
        ),
      },
    ],
    faq: [
      { q: "Do I need a lot of followers?", a: "Not for every campaign. You're paid for views, not followers. Some campaigns are open to everyone and others ask for a minimum follower count, which the brief says up front." },
      { q: "Is clipping someone's video allowed?", a: "Yes, when the owner has given permission, which is what a campaign's footage comes with. Cutting up videos you have no permission for can get your posts or your account taken down." },
      { q: "Can beginners do this?", a: "Yes. A phone and a free editing app are enough to start. Reposting campaigns are the easiest first step, because the clip is already made and you post it as it is." },
      { q: "Do I have to say the post is paid?", a: "Generally yes. Follow the disclosure the brief asks for, such as the platform's paid-partnership label and a clear #ad. It protects your account as well as the brand." },
    ],
    sources: [
      { label: "Digiday: WTF is clipping?, May 2025", href: "https://digiday.com/media/wtf-is-clipping/" },
      { label: "FTC: Disclosures 101 for Social Media Influencers", href: "https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers" },
    ],
    related: [
      { label: "Live campaigns and pay", href: "/earn" },
      { label: "Clipper guide", href: "/docs/for-clippers" },
      { label: "How views are verified", href: "/docs/view-verification" },
    ],
    published: "2026-12-28",
    updated: "2026-12-28",
  },
];

export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);
