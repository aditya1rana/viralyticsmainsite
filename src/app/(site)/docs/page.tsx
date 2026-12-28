import { ArrowUpRight, LifeBuoy, ShieldCheck, Activity } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { RowLink, RuleItem } from "@/components/ui/Open";
import { docs } from "@/content/docs";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Clipping campaign docs",
  description: "How Viralytics campaigns work: getting started, campaign models, preparing footage, writing guidelines, how views are verified, and the clipper guide.",
  path: "/docs",
});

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
      <section className="py-12 sm:py-16 lg:py-24">
        <Container>
          <div className="space-y-16">
            {categories.map((cat) => (
              <div key={cat}>
                <h2 className="eyebrow flex items-center gap-3 text-signal">
                  <span aria-hidden className="h-[2px] w-5 bg-signal" />
                  {cat}
                </h2>
                <div className="mt-8 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {docs
                    .filter((d) => d.category === cat)
                    .map((d, i) => (
                      <Reveal key={d.slug} delay={i * 0.05}>
                        <RuleItem href={`/docs/${d.slug}`}>
                          <div className="flex items-start justify-between gap-4">
                            <h3 className="wide text-xl font-bold tracking-[-0.02em] transition-colors group-hover:text-ember">{d.title}</h3>
                            <ArrowUpRight className="h-5 w-5 shrink-0 text-dim transition-all duration-300 group-hover:rotate-45 group-hover:text-signal" />
                          </div>
                          <p className="mt-3 text-pretty text-mute">{d.description}</p>
                          <p className="label mt-6 text-dim">{d.sections.length} sections</p>
                        </RuleItem>
                      </Reveal>
                    ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-20 grid gap-x-10 border-t border-line sm:grid-cols-3">
            {[
              { href: "/support", icon: LifeBuoy, t: "Support center", d: "Get help with a campaign or request." },
              { href: "/trust", icon: ShieldCheck, t: "Trust center", d: "How we operate and handle data." },
              { href: "/status", icon: Activity, t: "System status", d: "Live checks of our services." },
            ].map((x) => (
              <RowLink key={x.href} href={x.href}>
                <span className="flex items-center gap-4">
                  <x.icon className="h-5 w-5 shrink-0 text-signal transition-transform duration-500 group-hover:scale-110" />
                  <span>
                    <span className="block text-bone">{x.t}</span>
                    <span className="block text-sm text-mute">{x.d}</span>
                  </span>
                </span>
              </RowLink>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
