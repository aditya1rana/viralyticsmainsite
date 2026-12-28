import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/lib/site";

export type DocSection = { id: string; title: string; body: ReactNode };
export type Doc = {
  slug: string;
  category: "Getting started" | "Campaigns" | "Performance" | "Community" | "Reference";
  title: string;
  description: string;
  /** Title and description in search results, when the ones on the page are too short to stand alone. */
  seo?: { title: string; description: string };
  sections: DocSection[];
};

export const docs: Doc[] = [
  {
    slug: "getting-started",
    category: "Getting started",
    title: "Getting started with Viralytics",
    description: "What happens from your first call to your campaign going live, and what to prepare.",
    seo: {
      title: "How to start a clipping campaign",
      description: "The steps from first call to a live clipping campaign with Viralytics, and what to prepare: footage links, goals, platforms and brand guidelines.",
    },
    sections: [
      {
        id: "overview",
        title: "Overview",
        body: (
          <p>
            Viralytics turns long-form content into short-form clips and distributes them through a network of{" "}
            {site.clippersLabel} clippers on Instagram Reels, TikTok and YouTube Shorts, plus X where a campaign needs
            it. Every engagement follows the same six steps: discovery, planning, content creation, distribution,
            performance tracking and optimization.
          </p>
        ),
      },
      {
        id: "book",
        title: "1. Book a strategy call",
        body: (
          <p>
            The fastest way to start is a <a href={site.bookingUrl} target="_blank" rel="noopener noreferrer">strategy call</a>.
            You can also send an inquiry through the <Link href="/contact">contact page</Link>. We&apos;ll ask about your
            brand, goals, audience and the content you already have.
          </p>
        ),
      },
      {
        id: "prepare",
        title: "2. What to prepare",
        body: (
          <ul>
            <li>Links to your source content: long-form videos, podcasts, streams, footage or finished clips.</li>
            <li>Your goals: awareness, a launch, a release, audience growth.</li>
            <li>The platforms that matter most to you.</li>
            <li>Brand guidelines, required mentions, links or hashtags, and anything that&apos;s off limits.</li>
            <li>Any timing constraints, such as a launch or release date.</li>
          </ul>
        ),
      },
      {
        id: "plan",
        title: "3. Agree a campaign plan",
        body: (
          <p>
            We recommend a <Link href="/campaigns">campaign model</Link> (reposting, creative clipping or end-to-end),
            the platforms, the guidelines and the metrics we&apos;ll track. Budget, CPM rates, minimum view requirements,
            payout caps and eligibility rules are agreed for your campaign specifically.
          </p>
        ),
      },
      {
        id: "launch",
        title: "4. Launch and track",
        body: (
          <p>
            Once content and guidelines are approved, the campaign is briefed to the network. We monitor submissions and
            performance against the agreed metrics, report back, and look for ways to improve as results come in.
          </p>
        ),
      },
    ],
  },
  {
    slug: "campaign-models",
    category: "Campaigns",
    title: "Choosing a campaign model",
    description: "How reposting, creative clipping and end-to-end campaigns differ, and when to use each.",
    seo: {
      title: "Reposting vs creative vs end-to-end clipping",
      description: "How reposting, creative clipping and end-to-end campaigns differ: who edits, how much control you keep, and when to use each one.",
    },
    sections: [
      {
        id: "reposting",
        title: "Reposting campaigns",
        body: (
          <>
            <p>
              You provide finished clips, or approved editors prepare them. Once you approve the edits, clippers publish
              them exactly as supplied. Because nothing is re-edited, your brand identity stays consistent across every
              page that posts.
            </p>
            <p>
              <strong>Choose it when</strong> brand consistency matters more than creative variety: approved promotional
              content, a podcast with a defined style, or a music release.
            </p>
          </>
        ),
      },
      {
        id: "creative",
        title: "Creative clipping campaigns",
        body: (
          <>
            <p>
              Clippers receive your source footage and make their own edits within your guidelines, experimenting with
              hooks, styles, captions, subtitles, transitions, trending audio and formats.
            </p>
            <p>
              <strong>Choose it when</strong> you have a lot of long-form material and want as many creative angles as
              possible.
            </p>
          </>
        ),
      },
      {
        id: "end-to-end",
        title: "End-to-end campaigns",
        body: (
          <p>
            We coordinate the whole process: content collection, editing, guidelines, distribution, publishing,
            performance monitoring and reporting. <strong>Choose it when</strong> you want one accountable partner and
            minimal operational load.
          </p>
        ),
      },
      {
        id: "compare",
        title: "At a glance",
        body: (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th />
                  <th>Reposting</th>
                  <th>Creative</th>
                  <th>End-to-end</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Who edits</td>
                  <td>You / approved editors</td>
                  <td>Clippers</td>
                  <td>Viralytics</td>
                </tr>
                <tr>
                  <td>Brand control</td>
                  <td>High</td>
                  <td>Medium</td>
                  <td>High</td>
                </tr>
                <tr>
                  <td>Creative range</td>
                  <td>Low</td>
                  <td>High</td>
                  <td>Medium</td>
                </tr>
                <tr>
                  <td>Your involvement</td>
                  <td>Medium</td>
                  <td>Low</td>
                  <td>Low</td>
                </tr>
              </tbody>
            </table>
          </div>
        ),
      },
    ],
  },
  {
    slug: "content-requirements",
    category: "Campaigns",
    title: "Preparing your source content",
    description: "Formats, rights and practical tips for footage and clips you send us.",
    seo: {
      title: "How to prepare footage for clipping",
      description: "What footage works best for clipping, how to deliver files, and the rights and permissions you need before clips are posted.",
    },
    sections: [
      {
        id: "what-works",
        title: "What works well",
        body: (
          <p>
            Content with strong moments: podcasts, interviews, streams, talks, product demos, music videos, educational
            videos and behind-the-scenes footage. More material gives editors and clippers more angles to work with.
          </p>
        ),
      },
      {
        id: "delivery",
        title: "Delivering files",
        body: (
          <ul>
            <li>Share links from a cloud drive or video platform you control, rather than attachments.</li>
            <li>Send the highest quality you have. Vertical 9:16 is ideal for finished clips.</li>
            <li>Include separate logo files, fonts or brand assets if edits should use them.</li>
            <li>For reposting campaigns, send final files exactly as they should be published.</li>
          </ul>
        ),
      },
      {
        id: "rights",
        title: "Rights and permissions",
        body: (
          <p>
            Only send content you own or have permission to distribute, including music, guests and third-party
            footage. Content supplied for distribution will be shared with participating clippers and published
            publicly, so please don&apos;t include anything confidential.
          </p>
        ),
      },
    ],
  },
  {
    slug: "campaign-guidelines",
    category: "Campaigns",
    title: "Writing campaign guidelines",
    description: "How to brief the network so clips stay on-message.",
    seo: {
      title: "How to write a clipping campaign brief",
      description: "What to put in a clipping brief so clips stay on-message: the message, required tags, off-limits topics, platforms, examples and disclosure.",
    },
    sections: [
      {
        id: "include",
        title: "What to include",
        body: (
          <ul>
            <li>The message: what the content is about and who it&apos;s for.</li>
            <li>Required elements: mentions, tags, links, hashtags or on-screen text.</li>
            <li>Off-limits topics, moments or editing styles.</li>
            <li>Eligible platforms and the campaign window.</li>
            <li>Examples of clips you love and clips you don&apos;t.</li>
          </ul>
        ),
      },
      {
        id: "disclosure",
        title: "Disclosure",
        body: (
          <p>
            Paid promotion may need to be disclosed under platform rules and advertising laws where clips are seen.
            Campaign guidelines include the disclosure clippers should use, such as a platform&apos;s paid-partnership
            label or a clear <code>#ad</code>.
          </p>
        ),
      },
    ],
  },
  {
    slug: "performance-and-reporting",
    category: "Performance",
    title: "Performance, CPM and reporting",
    description: "How campaigns are measured, what eligible views are and how CPM pricing works.",
    seo: {
      title: "Clipping CPM, eligible views and reporting",
      description: "How clipping campaigns are measured: what an eligible view is, how pricing per 1,000 views (CPM) works, and what is reported.",
    },
    sections: [
      {
        id: "metrics",
        title: "What we measure",
        body: (
          <p>
            Depending on the campaign model and agreement, performance can be evaluated using eligible views, published
            video submissions, platform distribution, campaign performance and content engagement. The metrics are agreed
            before launch.
          </p>
        ),
      },
      {
        id: "cpm",
        title: "CPM-based campaigns",
        body: (
          <>
            <p>
              CPM means cost per thousand views. In CPM-based campaigns, compensation is calculated against verified
              eligible views. Budgets, CPM rates, minimum view requirements, maximum payouts and eligibility rules are
              set per campaign. There is no universal rate.
            </p>
            <blockquote>We don&apos;t guarantee views or virality. Campaigns are structured around measurable distribution.</blockquote>
          </>
        ),
      },
      {
        id: "reporting",
        title: "Reporting",
        body: (
          <p>
            We track submissions and performance through campaign dashboards and tracking workflows, and report according
            to the requirements agreed for your campaign.
          </p>
        ),
      },
    ],
  },
  {
    slug: "view-verification",
    category: "Performance",
    title: "How views are verified",
    description: "What makes a view eligible, and what doesn't count.",
    seo: {
      title: "How clipping views are verified",
      description: "How Viralytics checks that views are real: link review, platform analytics, and the clips and views that never count, such as bought or bot traffic.",
    },
    sections: [
      {
        id: "process",
        title: "Verification process",
        body: (
          <ol>
            <li>Clippers submit links to their published clips.</li>
            <li>Submissions are reviewed against the campaign brief.</li>
            <li>View counts are checked against each platform&apos;s own analytics.</li>
            <li>Views that can&apos;t be verified don&apos;t count toward the campaign.</li>
            <li>Views only count while the campaign is live. Views a clip gets after the campaign is paused or ended aren&apos;t paid.</li>
          </ol>
        ),
      },
      {
        id: "ineligible",
        title: "What doesn't count",
        body: (
          <ul>
            <li>Clips that break the campaign guidelines.</li>
            <li>Posts on platforms or outside the window the campaign allows.</li>
            <li>Views from bought traffic, bots or other artificial activity.</li>
            <li>Views that can&apos;t be confirmed at the source.</li>
          </ul>
        ),
      },
    ],
  },
  {
    slug: "for-clippers",
    category: "Community",
    title: "Clipper guide",
    description: "How to join the community, take part in campaigns and get paid.",
    seo: {
      title: "Clipper guide: campaigns, rules and payouts",
      description: "How to join Viralytics as a clipper, take part in a campaign, submit your clips and get paid for eligible, verified views.",
    },
    sections: [
      {
        id: "join",
        title: "Joining",
        body: (
          <p>
            Join the <a href={site.discordUrl} target="_blank" rel="noopener noreferrer">Viralytics Discord</a>. Campaign
            announcements, briefs and updates are shared there.
          </p>
        ),
      },
      {
        id: "campaigns",
        title: "Taking part in a campaign",
        body: (
          <ul>
            <li>Read the full brief: content, platforms, rules, window and payout terms.</li>
            <li>Reposting campaigns: post the supplied edits exactly as provided.</li>
            <li>Creative campaigns: make your own edits within the guidelines.</li>
            <li>Submit your published links as the campaign describes.</li>
          </ul>
        ),
      },
      {
        id: "payouts",
        title: "Payouts",
        body: (
          <p>
            Payouts follow each campaign&apos;s published terms, which can include CPM rates, minimum views and maximum
            payouts. Only eligible, verified views count. See <Link href="/docs/view-verification">how views are verified</Link>.
          </p>
        ),
      },
      {
        id: "conduct",
        title: "Conduct",
        body: (
          <p>
            No bought views or artificial engagement, no altering approved edits, and respect for platform rules and the
            brands and creators you clip for. Breaking the rules can mean removal from campaigns or the community.
          </p>
        ),
      },
    ],
  },
  {
    slug: "glossary",
    category: "Reference",
    title: "Glossary",
    description: "Short definitions of the terms used across Viralytics campaigns.",
    seo: {
      title: "Clipping glossary: CPM, clipper, eligible views",
      description: "Short definitions of clipping terms: clip, clipper, hook, reposting campaign, creative clipping, submission, eligible views and CPM.",
    },
    sections: [
      {
        id: "terms",
        title: "Terms",
        body: (
          <div className="table-wrap">
            <table>
              <tbody>
                {[
                  ["Clip", "A short vertical video, typically for Reels, TikTok or Shorts."],
                  ["Clipper", "A creator in our network who edits and/or publishes clips on their own pages."],
                  ["Hook", "The opening seconds of a clip, designed to stop the scroll."],
                  ["Reposting campaign", "Clippers publish approved edits exactly as supplied."],
                  ["Creative clipping campaign", "Clippers create their own edits from source footage within guidelines."],
                  ["End-to-end campaign", "Viralytics runs the process from content collection to reporting."],
                  ["Submission", "A link to a published clip, submitted for tracking."],
                  ["Eligible views", "Views that meet a campaign's rules and can be verified."],
                  ["CPM", "Cost per thousand views. Rates are set per campaign."],
                ].map(([t, d]) => (
                  <tr key={t}>
                    <td>
                      <strong>{t}</strong>
                    </td>
                    <td>{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      },
    ],
  },
];

export const getDoc = (slug: string) => docs.find((d) => d.slug === slug);
