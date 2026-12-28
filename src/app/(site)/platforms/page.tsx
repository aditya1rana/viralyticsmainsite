import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Section";
import { FinalCTA } from "@/components/home/Sections";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { platforms } from "@/content/platforms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Clipping on TikTok, Reels, Shorts and X",
  description: "Where our clippers post your clips: Instagram Reels, TikTok and YouTube Shorts, with X when a campaign needs it. See how we plan for each one.",
  path: "/platforms",
});

export default function PlatformsIndex() {
  return (
    <>
      <PageHero
        eyebrow="Platforms"
        title="Built for the feeds that matter."
        accent={["feeds"]}
        intro="Instagram Reels, TikTok and YouTube Shorts are our core platforms. X is added when a campaign calls for it."
        crumbs={[{ label: "Platforms", href: "/platforms" }]}
      />
      <section className="py-12 sm:py-16 lg:py-24">
        <Container>
          <ul className="border-t border-line-2">
            {platforms.map((p, i) => (
              <Reveal as="li" key={p.slug} delay={i * 0.05} className="border-b border-line">
                <Link href={`/platforms/${p.slug}`} className="group relative isolate grid items-center gap-6 py-10 sm:grid-cols-[64px_1fr_1fr_32px]">
                  <span
                    aria-hidden
                    className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 rounded-xl bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-6 sm:-right-6"
                  />
                  <PlatformIcon name={p.icon} className="h-9 w-9 text-bone transition-[color,scale] duration-500 group-hover:scale-110 group-hover:text-signal" />
                  <span className="display text-[clamp(1.8rem,3.4vw,3rem)] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2">{p.name}</span>
                  <span className="text-pretty text-mute">
                    {p.short}
                    {!p.primary && <span className="mt-1 block text-sm text-dim">Available on request</span>}
                  </span>
                  <ArrowUpRight className="hidden h-6 w-6 text-dim transition-all group-hover:rotate-45 group-hover:text-signal sm:block" />
                </Link>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>
      <FinalCTA />
    </>
  );
}
