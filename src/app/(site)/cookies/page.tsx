import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/ui/DocPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "Viralytics does not use tracking or advertising cookies.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <DocPage
      eyebrow="Legal"
      title="Cookie policy"
      intro="Short version: we don't track you. No tracking or advertising cookies, no cookie banner needed."
      updated={site.policyUpdated}
      toc={[
        { id: "our-site", label: "On our site" },
        { id: "third-party", label: "Third-party pages" },
        { id: "control", label: "Your controls" },
      ]}
      crumbs={[{ label: "Cookie policy", href: "/cookies" }]}
      related={[{ label: "Privacy policy", href: "/privacy" }]}
    >
      <h2 id="our-site" className="!mt-0">On our site</h2>
      <p>
        This website does not set analytics, advertising or tracking cookies, and does not use third-party tracking
        pixels. If we ever add cookies that aren&apos;t strictly necessary, we&apos;ll update this policy and ask for
        your consent first where the law requires it.
      </p>
      <p>
        If you sign in with Discord, we set two cookies that are strictly necessary for that: <code>vx_session</code>{" "}
        keeps you signed in until 30 days after your last visit, or until you sign out, and <code>vx_oauth</code> lasts 10 minutes while a
        sign-in finishes, to check it was started from your browser. Neither is used for tracking. Brand clients who
        sign in to their reports get <code>vx_client</code>, which keeps them signed in until 7 days after their last visit.
      </p>
      <p>
        We count visits without cookies; the <Link href="/privacy#collect">privacy policy</Link> explains how. In the
        clipper dashboard your browser also remembers when you last opened a page, so new campaigns and updated clips can
        be marked. That stays in your browser and is never sent to us.
      </p>

      <h2 id="third-party">Third-party pages</h2>
      <p>
        When you follow links to other services — for example our Cal.com booking page, our Discord server, or social
        platforms — those services may set their own cookies under their own policies.
      </p>

      <h2 id="control">Your controls</h2>
      <p>
        You can block or delete cookies in your browser settings at any time. For anything else, see our{" "}
        <Link href="/privacy">privacy policy</Link> or email <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </DocPage>
  );
}
