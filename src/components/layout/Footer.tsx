import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { DiscordLive } from "@/components/DiscordLive";
import { Container } from "@/components/ui/Section";
import { footerNav, site } from "@/lib/site";

const strip = ["Instagram Reels", "TikTok", "YouTube Shorts", "Reposting", "Creative clipping", "End-to-end", "1,000+ clippers"];

export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-line bg-ink-2">
      {/* Film-strip marquee */}
      <div className="overflow-hidden border-b border-line py-4" aria-hidden>
        <div className="marquee-track" style={{ ["--speed" as string]: "55s" }}>
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {strip.map((s) => (
                <span key={s + k} className="display flex items-center gap-8 px-8 text-[1.6rem] text-bone/15">
                  {s}
                  <span className="h-2 w-2 rounded-full bg-signal/60" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <Container className="py-16 lg:py-20">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3" aria-label="Viralytics home">
              <LogoMark className="h-8 w-auto" />
              <span className="display text-xl">VIRALYTICS</span>
            </Link>
            <p className="mt-6 max-w-sm text-pretty leading-relaxed text-mute">
              A creator-powered clipping and distribution company. We turn long-form video into short-form clips and
              put them in front of new audiences through a network of {site.clippersLabel} clippers.
            </p>
            <div className="mt-8 flex flex-col gap-3 text-[0.95rem]">
              <a
                href={site.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex w-fit items-center gap-2 text-bone hover:text-ember"
              >
                Book a strategy call
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" />
              </a>
              <a href={`mailto:${site.email}`} className="w-fit text-mute hover:text-bone">
                {site.email}
              </a>
              <a href={site.url} className="w-fit text-mute hover:text-bone">
                {site.url.replace("https://", "")}
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:col-span-8">
            {footerNav.map((col) => (
              <div key={col.title}>
                <h2 className="label text-dim">{col.title}</h2>
                <ul className="mt-5 space-y-3">
                  {col.items.map((item) => (
                    <li key={item.href}>
                      {item.external ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[0.95rem] text-mute transition-colors hover:text-bone"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link href={item.href} className="text-[0.95rem] text-mute transition-colors hover:text-bone">
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-6 rounded-2xl border border-line bg-panel p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#5865F2] text-white">
              <PlatformIcon name="discord" className="h-5 w-5" />
            </span>
            <div>
              <p className="font-medium text-bone">Clip with us</p>
              <p className="text-sm text-mute">
                <DiscordLive variant="inline" />
              </p>
            </div>
          </div>
          <a
            href={site.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-2 px-5 text-[0.95rem] text-bone transition-colors hover:border-bone/40"
          >
            Join the Discord <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-line pt-8 text-sm text-dim sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Viralytics. Founded by {site.founders.join(" and ")}.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/status" className="inline-flex items-center gap-2 hover:text-bone">
              <span className="rec-dot green" aria-hidden /> System status
            </Link>
            <Link href="/privacy" className="hover:text-bone">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-bone">
              Terms
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
