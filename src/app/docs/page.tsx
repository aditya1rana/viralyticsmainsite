import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, LifeBuoy, ShieldCheck, Activity } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { docs } from "@/content/docs";

export const metadata: Metadata = {
  title: "Docs",
  description: "Guides to Viralytics campaigns: getting started, campaign models, content requirements, performance, verification and the clipper guide.",
  alternates: { canonical: "/docs" },
};

export default function DocsIndex() {
  const categories = Array.from(new Set(docs.map((d) => d.category)));
  return (
    <>
      <PageHero
        eyebrow="Documentation"
        tc="DOC"
        title="Everything about how campaigns work."
        accent={["campaigns"]}
        intro="Practical guides for brands and clippers — from preparing your content to understanding eligible views."
        crumbs={[{ label: "Docs", href: "/docs" }]}
      />
      <section className="py-16 sm:py-24">
        <Container>
          <div className="space-y-16">
            {categories.map((cat) => (
              <div key={cat}>
                <h2 className="label text-signal">{cat}</h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {docs
                    .filter((d) => d.category === cat)
                    .map((d, i) => (
                      <Reveal key={d.slug} delay={i * 0.05}>
                        <Link
                          href={`/docs/${d.slug}`}
                          className="group flex h-full flex-col rounded-3xl border border-line bg-panel p-7 transition-colors hover:border-line-2"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <h3 className="wide text-xl font-bold tracking-[-0.02em]">{d.title}</h3>
                            <ArrowUpRight className="h-5 w-5 shrink-0 text-dim transition-all group-hover:rotate-45 group-hover:text-signal" />
                          </div>
                          <p className="mt-3 text-pretty text-mute">{d.description}</p>
                          <p className="label mt-auto pt-8 text-dim">{d.sections.length} sections</p>
                        </Link>
                      </Reveal>
                    ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-20 grid gap-4 sm:grid-cols-3">
            {[
              { href: "/support", icon: LifeBuoy, t: "Support center", d: "Get help with a campaign or request." },
              { href: "/trust", icon: ShieldCheck, t: "Trust center", d: "How we operate and handle data." },
              { href: "/status", icon: Activity, t: "System status", d: "Live checks of our services." },
            ].map((x) => (
              <Link key={x.href} href={x.href} className="group flex items-center gap-4 rounded-2xl border border-line px-5 py-5 hover:border-line-2">
                <x.icon className="h-5 w-5 text-signal" />
                <span>
                  <span className="block text-bone">{x.t}</span>
                  <span className="block text-sm text-mute">{x.d}</span>
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
