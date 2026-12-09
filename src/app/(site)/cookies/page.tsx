import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/ui/DocPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "The cookies Viralytics sets and what each one is for.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <DocPage
      eyebrow="Legal"
      title="Cookie policy"
      intro="Short version: one cookie to recognise returning visitors, the ones needed to sign in, and no advertising cookies."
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
        This website does not set advertising cookies and does not use third-party tracking pixels. It sets one
        analytics cookie: <code>vx_b</code> holds a random code so we can recognise your browser when you come back on a
        later day. Only this website reads it; it lasts up to 400 days and isn&apos;t shared with anyone. The{" "}
        <Link href="/privacy#collect">privacy policy</Link> explains what we record about visits.
      </p>
      <p>
        If you sign in with Discord or Google, we set two cookies that are strictly necessary for that: <code>vx_session</code>{" "}
        keeps you signed in until 30 days after your last visit, or until you sign out, and <code>vx_oauth</code> lasts 10 minutes while a
        sign-in finishes, to check it was started from your browser. Neither is used for tracking. Brand clients who
        sign in to their reports get <code>vx_client</code>, which keeps them signed in until 7 days after their last visit.
      </p>
      <p>
        In the clipper dashboard your browser also remembers when you last opened a page, so new campaigns and updated clips can
        be marked. That stays in your browser and is never sent to us.
      </p>

      <h2 id="third-party">Third-party pages</h2>
      <p>
        When you follow links to other services — for example our Cal.com booking page, our Discord server, or social
        platforms — those services may set their own cookies under their own policies.
      </p>

      <h2 id="control">Your controls</h2>
      <p>
        You can block or delete cookies in your browser settings at any time. Blocking <code>vx_b</code> doesn&apos;t
        change how the site works; your visits are then counted once a day. For anything else, see our{" "}
        <Link href="/privacy">privacy policy</Link> or email <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </DocPage>
  );
}
