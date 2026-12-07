import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/ui/DocPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Viralytics collects, uses and protects personal information.",
  alternates: { canonical: "/privacy" },
};

const toc = [
  { id: "who", label: "Who we are" },
  { id: "collect", label: "What we collect" },
  { id: "use", label: "How we use it" },
  { id: "basis", label: "Legal bases" },
  { id: "share", label: "Sharing & processors" },
  { id: "cookies", label: "Cookies" },
  { id: "retention", label: "Retention" },
  { id: "rights", label: "Your rights" },
  { id: "transfers", label: "International transfers" },
  { id: "children", label: "Children" },
  { id: "changes", label: "Changes" },
  { id: "contact", label: "Contact" },
];

export default function PrivacyPage() {
  return (
    <DocPage
      eyebrow="Legal"
      title="Privacy policy"
      intro="We collect as little as we can, use it only to work with you, and never sell it."
      updated={site.policyUpdated}
      toc={toc}
      crumbs={[{ label: "Privacy policy", href: "/privacy" }]}
      related={[
        { label: "Cookie policy", href: "/cookies" },
        { label: "Data deletion", href: "/data-deletion" },
        { label: "Terms of service", href: "/terms" },
      ]}
    >
      <h2 id="who" className="!mt-0">Who we are</h2>
      <p>
        This policy explains how Viralytics (&quot;Viralytics&quot;, &quot;we&quot;, &quot;us&quot;) handles personal
        information when you visit {site.url.replace("https://", "")}, contact us, book a call, or take part in our
        clipping community. Viralytics is responsible for the personal information described here.
      </p>

      <h2 id="collect">What we collect</h2>
      <h3>Information you give us</h3>
      <ul>
        <li>
          <strong>Inquiry and support forms:</strong> name, email, company, website or social profile, the service or
          topic you choose, and your message. We keep a copy in our own database so we can follow up.
        </li>
        <li>
          <strong>Call bookings:</strong> the details you enter on our Cal.com booking page, such as your name, email and
          any notes.
        </li>
        <li>
          <strong>Email:</strong> anything you send to {site.email}.
        </li>
        <li>
          <strong>Campaign materials:</strong> content, links and brand information you provide for a campaign.
        </li>
        <li>
          <strong>Clippers:</strong> your Discord profile, the social accounts and published links you submit, and
          information needed to process payouts under a campaign&apos;s terms.
        </li>
      </ul>
      <h3>Information collected automatically</h3>
      <p>
        Like most websites, our hosting provider records standard technical logs (such as IP address, browser type and
        pages requested) to operate and secure the site. We do not use advertising or tracking cookies.
      </p>
      <p>
        We count visits ourselves, without cookies. For each page you open we record the page, the site address, the
        website or search engine that sent you, your browser, device type and system, and the country your connection
        comes from. To tell visits apart we use a one-way code made from your IP address and browser that changes every
        day, so it can&apos;t follow you from one day to the next, and we don&apos;t store your IP address. If you are
        signed in, the visit is linked to your account. Our hosting provider, Vercel, also gives us page statistics
        without cookies.
      </p>
      <p>
        When you sign in with Discord, we record when you signed in and out, the site address, your browser, device type
        and system, and the country your connection comes from. We use this to keep accounts secure and to see how the
        site is used. We don&apos;t store your IP address with it.
      </p>

      <h2 id="use">How we use it</h2>
      <ul>
        <li>To reply to inquiries and support requests.</li>
        <li>To schedule and hold strategy calls.</li>
        <li>To scope, run, track and report on campaigns.</li>
        <li>To verify clipper submissions and process payouts.</li>
        <li>To keep the website and our community secure and free of abuse.</li>
        <li>To meet legal, tax and accounting obligations.</li>
      </ul>
      <p>We do not sell personal information, and we do not use it for third-party advertising.</p>

      <h2 id="basis">Legal bases</h2>
      <p>
        Where data-protection laws such as the GDPR apply, we rely on: taking steps at your request before entering a
        contract, and performing that contract; our legitimate interests in running and securing our business and
        replying to you; compliance with legal obligations; and your consent where we ask for it.
      </p>

      <h2 id="share">Sharing &amp; processors</h2>
      <p>We share information only as needed to run our services, with providers including:</p>
      <ul>
        <li>
          <strong>FormSubmit</strong>, which delivers website form submissions to our inbox.
        </li>
        <li>
          <strong>Cal.com</strong>, which hosts our booking page.
        </li>
        <li>
          <strong>Google</strong>, which provides our email inbox.
        </li>
        <li>
          <strong>Discord</strong>, which hosts our clipper community and delivers notifications, such as clip reviews
          and payouts, by direct message.
        </li>
        <li>
          <strong>Vercel</strong>, which hosts the website.
        </li>
      </ul>
      <p>
        Each provider handles data under its own terms and privacy policy. We may also disclose information if required
        by law, or to protect our rights, users or the public.
      </p>

      <h2 id="cookies">Cookies</h2>
      <p>
        This website does not set tracking or advertising cookies. Third-party pages we link to, such as Cal.com or
        Discord, may use their own cookies. See our <Link href="/cookies">cookie policy</Link>.
      </p>

      <h2 id="retention">Retention</h2>
      <p>
        We keep inquiry and correspondence data for as long as needed to respond and maintain our business
        relationship, and campaign and payout records for as long as required for accounting, tax and legal purposes.
        When information is no longer needed, we delete it.
      </p>

      <h2 id="rights">Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct, delete or export your personal
        information, to object to or restrict certain processing, and to withdraw consent. To exercise these rights,
        follow the steps on our <Link href="/data-deletion">data deletion page</Link> or email{" "}
        <a href={`mailto:${site.email}`}>{site.email}</a>. You may also have the right to complain to your local
        data-protection authority.
      </p>

      <h2 id="transfers">International transfers</h2>
      <p>
        Our providers may process information in countries other than yours. Where required, we rely on appropriate
        safeguards offered by those providers for such transfers.
      </p>

      <h2 id="children">Children</h2>
      <p>
        Our services are not directed at children under 16, and we don&apos;t knowingly collect their personal
        information. Clippers must meet the minimum age required by the platforms they post on and by Discord.
      </p>

      <h2 id="changes">Changes</h2>
      <p>
        We may update this policy from time to time. The date at the top shows when it was last revised. Material
        changes will be highlighted on this page.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions or requests about privacy: <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </DocPage>
  );
}
