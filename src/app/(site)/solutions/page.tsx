import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { solutions } from "@/content/solutions";
import { site } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Clipping for brands, podcasts, music and SaaS",
  description: "How clipping works for brands, podcasters, YouTubers, AI startups, artists and personal brands, and which campaign we'd start each of them with.",
  path: "/solutions",
});

export default function SolutionsIndex() {
  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title="Built for anyone with something worth watching."
        accent={["worth", "watching."]}
        intro="Every kind of content travels differently. Here's how we approach clipping and distribution for each type of client."
        crumbs={[{ label: "Solutions", href: "/solutions" }]}
        actions={<Button href={site.bookingUrl} size="lg">Book a strategy call</Button>}
      />
      <section className="py-12 sm:py-16 lg:py-24">
        <Container>
          <div className="grid border-t border-line-2 md:grid-cols-2">
            {solutions.map((s, i) => (
              <Reveal key={s.slug} delay={(i % 2) * 0.06} className={`border-b border-line ${i % 2 ? "md:border-l md:pl-10" : "md:pr-10"}`}>
                <Link href={`/solutions/${s.slug}`} className="group relative isolate block py-10">
                  <span
                    aria-hidden
                    className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 rounded-xl bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 md:-left-6 md:-right-6"
                  />
                  <div className="flex items-baseline justify-between">
                    <span className="display text-base text-signal">{String(i + 1).padStart(2, "0")}</span>
                    <ArrowUpRight className="h-6 w-6 text-dim transition-all group-hover:rotate-45 group-hover:text-signal" />
                  </div>
                  <h2 className="display mt-6 text-[clamp(1.8rem,3vw,2.6rem)] transition-[color,translate] duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2 group-hover:text-ember">
                    {s.title}
                  </h2>
                  <p className="mt-3 text-pretty text-lg text-mute">{s.headline}</p>
                  <p className="mt-6 text-sm text-dim">{s.source.join(" · ")}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
      <FinalCTA />
    </>
  );
}
