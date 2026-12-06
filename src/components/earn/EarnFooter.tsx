import { LogoMark } from "@/components/brand/Logo";
import { site } from "@/lib/site";

// Brand pages live on the main domain, so these are full addresses rather than in-app links.
const LINKS = [
  { href: site.url, label: "For brands" },
  { href: site.discordUrl, label: "Discord", external: true },
  { href: `${site.url}/support`, label: "Support" },
  { href: `${site.url}/terms`, label: "Terms" },
  { href: `${site.url}/privacy`, label: "Privacy" },
];

export function EarnFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
        <div className="flex items-center gap-3 text-mute">
          <LogoMark className="h-5 w-auto" />
          <span className="text-[0.9rem]">Viralytics Earn pays clippers for the views their posts get.</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-[0.9rem]">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="text-mute transition-colors hover:text-bone"
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
