import type { CSSProperties } from "react";
import { ClipPoster } from "@/components/reels/ClipPoster";
import { LiveClipperCount } from "@/components/DiscordLive";
import { Button } from "@/components/ui/Button";
import { ArrowLink } from "@/components/ui/Open";
import { Counter } from "@/components/ui/Counter";
import { StaggerWords, Reveal } from "@/components/ui/Reveal";
import { site } from "@/lib/site";
import { ReelDeck } from "@/components/reels/ReelDeck";
import { Parallax } from "@/components/ui/Parallax";
import { reels } from "@/content/reels";
import { Tunnel } from "./Tunnel";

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
    // overflow-clip, not hidden: hidden would make this section the scroller the clip's drift listens to.
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-clip pt-[68px]">
      {/* Layered cinematic background */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-ink" />
      <div
        aria-hidden
        className="absolute left-1/2 top-[42%] -z-10 h-[70vmin] w-[110vmin] -translate-x-1/2 -translate-y-1/2 glow"
        style={{ "--glow": "rgb(255 90 31 / 0.13)", "--soft": "120px", "--glow-lite": "rgb(255 90 31 / 0.085)" } as CSSProperties}
      />

      {/* Frames flying toward the viewer */}
      <Tunnel>
        {FRAMES.map((f) => (
          <div key={f.i} className="tunnel-frame" style={f.style}>
            <ClipPoster reel={reels[f.i % reels.length]} sizes="160px" eager />
          </div>
        ))}
      </Tunnel>
      {/* Readability vignette */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_60%_at_30%_50%,rgba(8,8,8,0.95)_0%,rgba(8,8,8,0.8)_45%,rgba(8,8,8,0.4)_80%,transparent_100%)]"
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-b from-transparent to-ink" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-44 bg-gradient-to-b from-ink via-ink/80 to-transparent" />

      <div className="mx-auto grid w-full max-w-[1320px] flex-1 items-center gap-x-10 gap-y-10 px-4 pb-14 pt-8 sm:px-6 sm:pt-14 lg:grid-cols-12 lg:grid-rows-[auto_auto] lg:gap-y-12 lg:px-10 lg:py-10">
        <div className="lg:col-span-7 lg:self-end">
          <Reveal y={10} load>
            <p className="eyebrow flex items-center gap-3 text-mute">
              <span aria-hidden className="h-[2px] w-5 bg-signal" />
              <span>
                Short-form clipping &amp; <span className="hidden sm:inline">creator-powered </span>distribution
              </span>
            </p>
          </Reveal>

          <h1 className="display mt-5 text-[clamp(2.9rem,6.2vw,5.4rem)] leading-[0.9] sm:mt-7">
            <StaggerWords text="Your content." className="block" load />
            <StaggerWords text="Everywhere." className="block text-signal" delay={0.18} load />
          </h1>

          <Reveal delay={0.45} className="mt-6 max-w-xl sm:mt-8" load>
            <p className="text-pretty text-[1.075rem] leading-relaxed text-mute sm:text-xl">
              We cut your videos into short clips and get them posted on hundreds of creator pages across Instagram, TikTok and YouTube.
            </p>
          </Reveal>

          <Reveal delay={0.55} className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row" load>
            <Button href={site.bookingUrl} size="lg" className="w-full sm:w-auto">
              Book a strategy call
            </Button>
            <Button href="/contact" variant="ghost" size="lg" arrow={false} className="max-sm:hidden!">
              Send an inquiry
            </Button>
          </Reveal>
          <Reveal delay={0.6} className="mt-2 flex justify-between sm:mt-5" load>
            <ArrowLink href="/services" tone="mute" className="min-h-11 text-[0.95rem] font-normal">
              or explore our services
            </ArrowLink>
            <ArrowLink href="/contact" tone="mute" className="min-h-11 text-[0.95rem] font-normal sm:hidden">
              Send an inquiry
            </ArrowLink>
          </Reveal>
        </div>

        <Reveal delay={0.7} y={0} className="max-lg:order-last lg:col-span-7 lg:self-start" load>
            <dl className="grid max-w-2xl grid-cols-2 gap-y-5 border-t border-line pt-5 sm:grid-cols-4">
              {[
                { k: "Clippers", v: <LiveClipperCount />, live: true },
                { k: "Posts published", v: <Counter to={site.postsPublished} suffix="+" /> },
                { k: "Accounts", v: <Counter to={site.accounts} suffix="+" /> },
                { k: "Platforms", v: <span>4</span> },
              ].map((x, i) => (
                <div
                  key={x.k}
                  className={`pr-4 ${i % 2 ? "border-l border-line pl-5" : ""} ${i === 2 ? "sm:border-l sm:border-line sm:pl-5" : ""}`}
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

        <Reveal delay={0.35} y={40} className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-center" load>
          <Parallax>
            <ReelDeck reels={reels} />
          </Parallax>
        </Reveal>
      </div>
    </section>
  );
}
