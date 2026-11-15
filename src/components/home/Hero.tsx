import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import { ClipTile } from "@/components/visual/ClipTile";
import { LiveClipperCount } from "@/components/DiscordLive";
import { Button } from "@/components/ui/Button";
import { Counter } from "@/components/ui/Counter";
import { StaggerWords, Reveal } from "@/components/ui/Reveal";
import { site } from "@/lib/site";
import { ReelDeck } from "@/components/reels/ReelDeck";
import { Parallax } from "@/components/ui/Parallax";
import { reels } from "@/content/reels";

// Deterministic pseudo-random layout so server and client agree.
function rand(i: number) {
  const x = Math.sin(i * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const FRAMES = Array.from({ length: 26 }, (_, i) => {
  const angle = rand(i + 1) * Math.PI * 2;
  // Keep the centre clear for the headline: frames travel along an ellipse ring.
  const r = 0.55 + rand(i + 7) * 0.45;
  const x = Math.cos(angle) * r * 44; // vw
  const y = Math.sin(angle) * r * 34; // vh
  const dur = 15 + rand(i + 3) * 9;
  return {
    i,
    style: {
      "--x": `${x.toFixed(2)}vw`,
      "--y": `${y.toFixed(2)}vh`,
      "--w": `${Math.round(92 + rand(i + 11) * 70)}px`,
      "--dur": `${dur.toFixed(1)}s`,
      "--delay": `${(-rand(i + 5) * dur).toFixed(1)}s`,
      "--ry": `${((x > 0 ? -1 : 1) * (6 + rand(i + 2) * 14)).toFixed(1)}deg`,
    } as CSSProperties,
  };
});

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[68px]">
      {/* Layered cinematic background */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-ink" />
      <div aria-hidden className="grid-lines absolute inset-0 -z-20 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
      <div
        aria-hidden
        className="absolute left-1/2 top-[42%] -z-10 h-[70vmin] w-[110vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal/[0.13] blur-[120px]"
      />

      {/* Frames flying toward the viewer */}
      <div aria-hidden className="tunnel pointer-events-none absolute inset-0 -z-10">
        {FRAMES.map((f) => (
          <div key={f.i} className="tunnel-frame" style={{ ...f.style, fontSize: "calc(var(--w) / 6.2)" }}>
            <ClipTile seed={f.i} />
          </div>
        ))}
      </div>
      {/* Readability vignette */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_60%_at_30%_50%,rgba(8,8,8,0.95)_0%,rgba(8,8,8,0.8)_45%,rgba(8,8,8,0.4)_80%,transparent_100%)]"
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-b from-transparent to-ink" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-44 bg-gradient-to-b from-ink via-ink/80 to-transparent" />

      <div className="mx-auto grid w-full max-w-[1320px] flex-1 items-center gap-14 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-10">
        <div className="lg:col-span-7">
          <Reveal y={10}>
            <p className="eyebrow flex items-center gap-3 text-mute">
              <span aria-hidden className="h-[2px] w-5 bg-signal" />
              Short-form clipping &amp; creator-powered distribution
            </p>
          </Reveal>

          <h1 className="display mt-7 text-[clamp(3rem,6.2vw,5.4rem)] leading-[0.9]">
            <StaggerWords text="Your content." className="block" />
            <StaggerWords text="Everywhere." className="block text-signal" delay={0.18} />
          </h1>

          <Reveal delay={0.45} className="mt-8 max-w-xl">
            <p className="text-pretty text-[1.075rem] leading-relaxed text-mute sm:text-xl">
              Viralytics helps brands, creators and businesses scale their reach through short-form clipping and
              creator-powered distribution across Instagram, TikTok and YouTube.
            </p>
          </Reveal>

          <Reveal delay={0.55} className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button href={site.bookingUrl} size="lg" className="w-full sm:w-auto">
              Book a strategy call
            </Button>
            <Button href="/contact" variant="ghost" size="lg" arrow={false} className="w-full sm:w-auto">
              Send an inquiry
            </Button>
          </Reveal>
          <Reveal delay={0.6} className="mt-5">
            <Link href="/services" className="group inline-flex items-center gap-2 text-[0.95rem] text-mute hover:text-bone">
              or explore our services
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>

          <Reveal delay={0.7} y={0} className="mt-12">
            <dl className="grid max-w-2xl grid-cols-2 overflow-hidden rounded-2xl border border-line bg-ink/60 backdrop-blur-md sm:grid-cols-4">
              {[
                { k: "Clippers", v: <LiveClipperCount />, live: true },
                { k: "Posts published", v: <Counter to={site.postsPublished} suffix="+" /> },
                { k: "Accounts", v: <Counter to={site.accounts} suffix="+" /> },
                { k: "Platforms", v: <span>4</span> },
              ].map((x, i) => (
                <div
                  key={x.k}
                  className={`px-4 py-4 sm:px-5 ${i % 2 ? "border-l border-line" : ""} ${i >= 2 ? "border-t border-line sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}
                >
                  <dt className="label flex items-center gap-1.5 text-dim">
                    {x.live && <span className="rec-dot green !h-1.5 !w-1.5" aria-hidden />}
                    {x.k}
                  </dt>
                  <dd className="display mt-1.5 text-[1.55rem] text-bone sm:text-[1.7rem]">{x.v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={0.35} y={40} className="lg:col-span-5">
          <Parallax>
            <ReelDeck reels={reels} />
          </Parallax>
        </Reveal>
      </div>
    </section>
  );
}
