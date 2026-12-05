import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/ui/DocPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms that apply to using the Viralytics website and services.",
  alternates: { canonical: "/terms" },
};

const toc = [
  { id: "acceptance", label: "Acceptance" },
  { id: "services", label: "Our services" },
  { id: "campaigns", label: "Campaign agreements" },
  { id: "no-guarantee", label: "No guaranteed results" },
  { id: "content", label: "Your content" },
  { id: "clippers", label: "Clipper participation" },
  { id: "conduct", label: "Acceptable use" },
  { id: "ip", label: "Our intellectual property" },
  { id: "third-party", label: "Third-party services" },
  { id: "disclaimers", label: "Disclaimers" },
  { id: "liability", label: "Limitation of liability" },
  { id: "termination", label: "Suspension & termination" },
  { id: "changes", label: "Changes" },
  { id: "contact", label: "Contact" },
];

export default function TermsPage() {
  return (
    <DocPage
      eyebrow="Legal"
      title="Terms of service"
      intro="The ground rules for using our website and working with Viralytics."
      updated={site.policyUpdated}
      toc={toc}
      crumbs={[{ label: "Terms of service", href: "/terms" }]}
      related={[
        { label: "Privacy policy", href: "/privacy" },
        { label: "Clipper guide", href: "/docs/for-clippers" },
      ]}
    >
      <h2 id="acceptance" className="!mt-0">Acceptance</h2>
      <p>
        These terms apply to your use of {site.url.replace("https://", "")} and to services provided by Viralytics
        (&quot;we&quot;, &quot;us&quot;). By using the website or our services you agree to them. If you use them on
        behalf of an organization, you confirm you&apos;re authorized to accept these terms for it.
      </p>

      <h2 id="services">Our services</h2>
      <p>
        Viralytics provides short-form content clipping and content distribution through a network of independent
        clippers, including reposting campaigns, creative clipping campaigns and end-to-end campaigns. Descriptions on
        this website are general and may change.
      </p>

      <h2 id="campaigns">Campaign agreements</h2>
      <p>
        Each campaign is governed by the specific terms agreed with the client in writing (for example a proposal,
        order or agreement), including scope, platforms, budget, pricing model, CPM rates, minimum view requirements,
        maximum payouts, eligibility rules, timelines and reporting. If those campaign terms conflict with these terms,
        the campaign terms prevail for that campaign.
      </p>

      <h2 id="no-guarantee">No guaranteed results</h2>
      <p>
        Audience response is outside anyone&apos;s control. Unless expressly agreed in writing for a specific campaign,
        we do not guarantee any number of views, engagement, followers, sales or virality. Where a campaign is priced
        against verified eligible views, only views that meet that campaign&apos;s rules and can be verified count.
      </p>

      <h2 id="content">Your content</h2>
      <ul>
        <li>You keep ownership of content you provide.</li>
        <li>
          You grant Viralytics and participating clippers a license to edit (where the campaign allows), reproduce,
          publish and distribute that content for the campaign, on the agreed platforms and for the agreed period.
        </li>
        <li>
          You confirm you own or have the rights and permissions needed for that use, including music, footage, guests
          and trademarks, and that the content doesn&apos;t break any law or platform rule.
        </li>
        <li>
          Published clips live on third-party platforms and clipper accounts. We&apos;ll coordinate reasonable takedown
          requests after a campaign but can&apos;t guarantee removal of every copy from the internet.
        </li>
      </ul>

      <h2 id="clippers">Clipper participation</h2>
      <p>
        Clippers take part as independent creators, not employees or agents of Viralytics. Each campaign&apos;s brief
        sets out its rules, eligible platforms, window and payout terms. Clippers must follow those rules, platform
        terms and applicable disclosure requirements. Payouts are made only for eligible, verified results, and we may
        withhold payouts or remove participants for fraud, artificial engagement or rule breaches. See the{" "}
        <Link href="/docs/for-clippers">clipper guide</Link>.
      </p>

      <h2 id="conduct">Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Use bots, bought views, engagement schemes or any artificial activity in campaigns.</li>
        <li>Submit unlawful, infringing, hateful, deceptive or harmful content.</li>
        <li>Interfere with the security or operation of the website or our community.</li>
        <li>Misrepresent your identity or your relationship with Viralytics.</li>
      </ul>

      <h2 id="ip">Our intellectual property</h2>
      <p>
        The Viralytics name, logo, website design and content are ours or used with permission. You may not use them
        without our written consent, except to refer to us accurately.
      </p>

      <h2 id="third-party">Third-party services</h2>
      <p>
        We use and link to third-party services such as Instagram, TikTok, YouTube, X, Discord, Cal.com and FormSubmit.
        Their own terms apply, and we&apos;re not responsible for their availability, policies or decisions, including
        changes to algorithms, reach or account status.
      </p>

      <h2 id="disclaimers">Disclaimers</h2>
      <p>
        The website is provided &quot;as is&quot;. To the extent permitted by law, we disclaim implied warranties of
        merchantability, fitness for a particular purpose and non-infringement.
      </p>

      <h2 id="liability">Limitation of liability</h2>
      <p>
        To the extent permitted by law, Viralytics will not be liable for indirect, incidental, special, consequential
        or punitive damages, or for lost profits, revenue or data. Our total liability arising from a campaign is
        limited to the fees paid to us for that campaign in the three months before the claim, unless the campaign
        terms say otherwise. Nothing in these terms limits liability that cannot be limited by law.
      </p>

      <h2 id="termination">Suspension &amp; termination</h2>
      <p>
        We may suspend or end access to our services or community for breach of these terms or campaign rules. Terms
        that by their nature should survive (such as content licenses for already published clips, disclaimers and
        limitations of liability) continue after termination.
      </p>

      <h2 id="changes">Changes</h2>
      <p>
        We may update these terms. The date at the top shows the latest revision. Continued use after changes means you
        accept the updated terms.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </DocPage>
  );
}
