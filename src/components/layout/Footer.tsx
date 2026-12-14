import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { DiscordLive } from "@/components/DiscordLive";
import { Container } from "@/components/ui/Section";
import { footerNav, site } from "@/lib/site";


export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-line bg-ink-2">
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
                className="group inline-flex w-fit items-center gap-2 text-bone transition-colors hover:text-ember"
              >
                <span className="link-u">Book a strategy call</span>
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" />
              </a>
              <a href={`mailto:${site.email}`} className="link-u w-fit text-mute hover:text-bone">
                {site.email}
              </a>
              <a href={site.url} className="link-u w-fit text-mute hover:text-bone">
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
                          className="link-u text-[0.95rem] text-mute hover:text-bone"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link href={item.href} className="link-u text-[0.95rem] text-mute hover:text-bone">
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

        <div className="group mt-16 flex flex-col gap-6 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#5865F2] text-white transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-rotate-12">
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
            data-magnetic
            className="group/btn inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-2 px-5 text-[0.95rem] text-bone transition-[border-color,background,translate,transform] duration-300 hover:border-[#5865F2] hover:bg-[#5865F2] active:scale-[0.96]"
          >
            Join the Discord <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:rotate-45" />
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
