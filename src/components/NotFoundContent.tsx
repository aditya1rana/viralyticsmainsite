import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";

type Action = { href: string; label: string };

/**
 * The 404 message without any header or footer, so each section's own layout frames it. `full` is the
 * big version for public pages; dashboards get a compact one that sits inside their shell.
 */
export function NotFoundContent({
  primary,
  secondary,
  links = [],
  full = true,
}: {
  primary: Action;
  secondary?: Action & { external?: boolean };
  links?: Action[];
  full?: boolean;
}) {
  const body = (
    <>
      <p className="label flex items-center gap-3 text-mute">
        <span className="rec-dot" aria-hidden /> Signal lost · 404
      </p>
      <h1 className={`display mt-6 ${full ? "text-[clamp(3rem,10vw,8rem)]" : "text-[clamp(2.2rem,5vw,3.6rem)]"}`}>
        This clip <span className="text-signal">didn&apos;t make the cut.</span>
      </h1>
      <p className="mt-6 max-w-xl text-lg text-mute">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Button href={primary.href} size="lg" arrow={false}>
          {primary.label}
        </Button>
        {secondary && (
          <Button href={secondary.href} variant="ghost" size="lg" arrow={Boolean(secondary.external)}>
            {secondary.label}
          </Button>
        )}
      </div>
      {links.length > 0 && (
        <p className="mt-10 text-sm text-dim">
          Looking for something specific? Try{" "}
          {links.map((l, i) => (
            <span key={l.href}>
              <Link href={l.href} className="text-mute underline underline-offset-4 hover:text-bone">
                {l.label}
              </Link>
              {i < links.length - 2 ? ", " : i === links.length - 2 ? " or " : "."}
            </span>
          ))}
        </p>
      )}
    </>
  );
  if (!full) return <section className="py-10 lg:py-16">{body}</section>;
  return (
    <section className="relative isolate flex min-h-[70svh] items-center overflow-hidden py-16">
      <div aria-hidden className="grid-lines absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <Container>{body}</Container>
    </section>
  );
}
