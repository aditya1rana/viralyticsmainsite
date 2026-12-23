import { CalmLink as Link } from "@/components/ui/CalmLink";
import { LogoMark } from "@/components/brand/Logo";
import { CrossLink } from "@/components/layout/CrossLink";
import { site } from "@/lib/site";

const LINKS = [
  { href: "/docs/for-clippers", label: "Clipper guide" },
  { href: "/support", label: "Support" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
];

export function EarnFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-ink-2">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
        <div className="flex items-center gap-3 text-mute">
          <LogoMark className="h-5 w-auto" />
          <span className="text-[0.9rem]">Viralytics Earn pays clippers for the views their posts get.</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 text-[0.95rem] text-mute">
          <CrossLink to="brands" className="min-h-11 text-bone hover:text-ember">
            For brands &amp; creators
          </CrossLink>
          <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-11 items-center transition-colors hover:text-bone">
            <span className="link-u">Discord</span>
          </a>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="group inline-flex min-h-11 items-center transition-colors hover:text-bone">
              <span className="link-u">{l.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
