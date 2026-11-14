import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/ui/DocPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Data deletion",
  description: "How to request deletion of your personal data held by Viralytics.",
  alternates: { canonical: "/data-deletion" },
};

const mailto = `mailto:${site.email}?subject=${encodeURIComponent("Data deletion request")}&body=${encodeURIComponent(
  "Name:\nEmail address(es) you used with Viralytics:\nDiscord username (if any):\nWhat you'd like deleted (everything, or specific data):\n",
)}`;

export default function DataDeletionPage() {
  return (
    <DocPage
      eyebrow="Your data"
      title="Data deletion"
      intro="You can ask us to delete the personal information we hold about you at any time."
      updated={site.policyUpdated}
      toc={[
        { id: "how", label: "How to request deletion" },
        { id: "what", label: "What we delete" },
        { id: "keep", label: "What we may keep" },
        { id: "third-party", label: "Third-party platforms" },
        { id: "timing", label: "Timing & confirmation" },
      ]}
      crumbs={[{ label: "Data deletion", href: "/data-deletion" }]}
      related={[
        { label: "Privacy policy", href: "/privacy" },
        { label: "Support", href: "/support" },
      ]}
    >
      <h2 id="how" className="!mt-0">How to request deletion</h2>
      <ol>
        <li>
          Email <a href={mailto}>{site.email}</a> with the subject <code>Data deletion request</code> (the link opens a
          pre-filled template), or use the <Link href="/support">support form</Link> and choose &quot;Data or privacy
          request&quot;.
        </li>
        <li>Include the email address(es) and, if relevant, the Discord username you used with us.</li>
        <li>Tell us whether you want everything deleted or only specific information.</li>
      </ol>
      <p>We may ask you to confirm the request from the same email address so we don&apos;t delete the wrong person&apos;s data.</p>

      <h2 id="what">What we delete</h2>
      <ul>
        <li>Inquiry and support form submissions and related email correspondence.</li>
        <li>Contact details held for booking and follow-up.</li>
        <li>Clipper records such as submitted links and account handles, where not needed for open payouts.</li>
      </ul>

      <h2 id="keep">What we may keep</h2>
      <p>
        We may keep limited records where we&apos;re legally required to (for example invoices, payout and tax
        records), or where needed to resolve disputes or prevent fraud. We keep these only as long as necessary and
        delete them afterwards.
      </p>

      <h2 id="third-party">Third-party platforms</h2>
      <p>
        Deleting data held by Viralytics doesn&apos;t delete data held by other services. Bookings are also stored by
        Cal.com, and messages you posted in our Discord are held by Discord — you can delete those directly through
        those services. Clips published on social platforms are controlled by the accounts that posted them; we&apos;ll
        help coordinate takedown requests for campaigns we ran.
      </p>

      <h2 id="timing">Timing &amp; confirmation</h2>
      <p>
        We aim to complete deletion requests within 30 days and will confirm by email once done, or explain if any
        information must be retained.
      </p>
    </DocPage>
  );
}
