import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container, SectionHeading } from "@/components/ui/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Trust center",
  description: "How Viralytics operates: honest claims, verified views, rights and permissions, data handling and security.",
  alternates: { canonical: "/trust" },
};

const commitments = [
  { t: "No made-up numbers", d: "We only publish results that have been tracked and verified. No invented stats, testimonials or client logos." },
  { t: "No guaranteed virality", d: "We structure campaigns around measurable distribution and verified eligible views — never promises nobody can keep." },
  { t: "Verified views only", d: "Submissions are checked against the brief and platform analytics. Views that can't be verified don't count." },
  { t: "Clear, per-campaign terms", d: "Budgets, CPM rates and eligibility rules are agreed for each campaign. No hidden universal pricing." },
  { t: "Brand control by design", d: "Reposting campaigns publish only edits you've approved, exactly as supplied." },
  { t: "Minimal data", d: "This site collects what you send us and visit statistics we measure ourselves, uses no advertising cookies, and never sells data." },
];

const links = [
  { href: "/security", t: "Security", d: "How we protect information and how to report a vulnerability." },
  { href: "/privacy", t: "Privacy policy", d: "What we collect, why, and your rights." },
  { href: "/terms", t: "Terms of service", d: "The rules for using this website and our services." },
  { href: "/cookies", t: "Cookie policy", d: "Which cookies this site uses and what each one is for." },
  { href: "/data-deletion", t: "Data deletion", d: "How to ask us to delete your data." },
  { href: "/status", t: "System status", d: "Live checks of our services." },
];

export default function TrustPage() {
  return (
    <>
      <PageHero
        eyebrow="Trust center"
        tc="TRS"
        title="Built on claims we can back up."
        accent={["back", "up."]}
        intro="Distribution only works when the reach is real. Here's how we run campaigns, handle information and keep our promises honest."
        crumbs={[{ label: "Trust center", href: "/trust" }]}
      />
      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading tc="01" eyebrow="Our commitments" title="What you can hold us to." />
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {commitments.map((c, i) => (
              <Reveal key={c.t} delay={(i % 3) * 0.06}>
                <div className="h-full rounded-3xl border border-line bg-panel p-7">
                  <p className="display text-[2.4rem] leading-none text-transparent [-webkit-text-stroke:1.2px_var(--signal)]">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="wide mt-8 text-xl font-bold">{c.t}</h3>
                  <p className="mt-3 text-pretty text-mute">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-2 py-20 sm:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading tc="02" eyebrow="Sub-processors" title="Who helps us run things." intro="The third-party services involved when you interact with this website." />
            </div>
            <Reveal delay={0.1} className="lg:col-span-7">
              <div className="overflow-x-auto rounded-3xl border border-line bg-panel">
                <table className="w-full min-w-[520px] text-left">
                  <thead>
                    <tr className="border-b border-line">
                      <th className="label px-6 py-4 font-normal text-dim">Service</th>
                      <th className="label px-6 py-4 font-normal text-dim">Purpose</th>
                      <th className="label px-6 py-4 font-normal text-dim">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-[0.95rem]">
                    {[
                      ["Cal.com", "Booking strategy calls", "Name, email, booking details"],
                      ["FormSubmit", "Delivering form submissions to our inbox", "Form contents"],
                      ["Google (Gmail)", "Our business email inbox", "Emails and form submissions"],
                      ["Discord", "Clipper community and campaign briefs", "Discord profile and messages"],
                      ["Hosting provider", "Serving this website", "Standard request logs"],
                    ].map(([a, b, c]) => (
                      <tr key={a}>
                        <td className="px-6 py-4 text-bone">{a}</td>
                        <td className="px-6 py-4 text-mute">{b}</td>
                        <td className="px-6 py-4 text-mute">{c}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading tc="03" eyebrow="Policies" title="Read the details." />
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="group flex items-start justify-between gap-4 rounded-2xl border border-line bg-panel p-6 hover:border-line-2">
                <span>
                  <span className="block font-medium text-bone">{l.t}</span>
                  <span className="mt-1 block text-sm text-mute">{l.d}</span>
                </span>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-dim transition-all group-hover:rotate-45 group-hover:text-signal" />
              </Link>
            ))}
          </div>
          <p className="mt-10 text-mute">
            Questions about trust or compliance? Email{" "}
            <a href={`mailto:${site.email}`} className="text-bone underline decoration-signal underline-offset-4">
              {site.email}
            </a>
            .
          </p>
        </Container>
      </section>
    </>
  );
}
