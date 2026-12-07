import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/ui/DocPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Security",
  description: "How Viralytics protects information shared with us, and how to report a security issue.",
  alternates: { canonical: "/security" },
};

const toc = [
  { id: "approach", label: "Our approach" },
  { id: "website", label: "This website" },
  { id: "content", label: "Your content" },
  { id: "access", label: "Access & accounts" },
  { id: "payments", label: "Payments" },
  { id: "report", label: "Report a vulnerability" },
];

export default function SecurityPage() {
  return (
    <DocPage
      eyebrow="Security"
      title="Security at Viralytics"
      intro="We keep our footprint small: we collect little, store little and rely on established providers for the rest."
      updated={site.policyUpdated}
      toc={toc}
      related={[
        { label: "Trust center", href: "/trust" },
        { label: "Privacy policy", href: "/privacy" },
        { label: "System status", href: "/status" },
      ]}
    >
      <h2 id="approach" className="!mt-0">Our approach</h2>
      <p>
        Viralytics is a content clipping and distribution company, not a data company. The best protection for your
        information is not collecting it in the first place, so we limit what we ask for to what we need to run your
        campaign and reply to you.
      </p>

      <h2 id="website">This website</h2>
      <ul>
        <li>Served exclusively over HTTPS.</li>
        <li>No user accounts or passwords are stored on this site.</li>
        <li>No advertising cookies or third-party tracking pixels. One first-party cookie counts returning visitors.</li>
        <li>Forms are delivered to our inbox through FormSubmit and include basic spam protection.</li>
        <li>Bookings are handled by Cal.com on its own secured infrastructure.</li>
      </ul>

      <h2 id="content">Your content</h2>
      <p>
        Distribution campaigns are public by nature: content you supply for distribution is shared with participating
        clippers and published on social platforms. Please share files through links you control (for example a cloud
        drive folder) so you can revoke access after the campaign, and never send material that must stay confidential.
      </p>

      <h2 id="access">Access &amp; accounts</h2>
      <p>
        We never ask for your social media passwords. If a campaign requires access to an account or tool, we&apos;ll
        agree the safest available method with you, such as the platform&apos;s own delegated-access features.
      </p>

      <h2 id="payments">Payments</h2>
      <p>
        This website does not collect or store card or bank details. Campaign invoicing and payouts are handled through
        the payment methods agreed for each campaign.
      </p>

      <h2 id="report">Report a vulnerability</h2>
      <p>
        If you believe you&apos;ve found a security issue with this website or our services, email{" "}
        <a href={`mailto:${site.email}?subject=Security%20report`}>{site.email}</a> with the subject{" "}
        <code>Security report</code>, a description and steps to reproduce. Please give us reasonable time to fix the
        issue before disclosing it, and don&apos;t access data that isn&apos;t yours. See also our{" "}
        <Link href="/trust">trust center</Link>.
      </p>
    </DocPage>
  );
}
