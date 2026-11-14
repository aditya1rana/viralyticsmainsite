import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Reveal, StaggerWords } from "./Reveal";
import { Container, Eyebrow } from "./Section";

export function PageHero({
  eyebrow,
  tc,
  title,
  accent,
  intro,
  actions,
  crumbs,
  aside,
}: {
  eyebrow: string;
  tc?: string;
  title: string;
  accent?: string[];
  intro?: ReactNode;
  actions?: ReactNode;
  crumbs?: { label: string; href: string }[];
  aside?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-line pb-16 pt-[140px] sm:pb-24 sm:pt-[170px]">
      <div aria-hidden className="grid-lines absolute inset-0 -z-10 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <div aria-hidden className="absolute -top-40 left-[10%] -z-10 h-[420px] w-[720px] rounded-full bg-signal/[0.11] blur-[120px]" />
      <Container>
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-8">
            <ol className="label flex flex-wrap items-center gap-2 text-dim">
              <li>
                <Link href="/" className="hover:text-bone">
                  Home
                </Link>
              </li>
              {crumbs.map((c, i) => (
                <li key={c.href} className="flex items-center gap-2">
                  <ChevronRight className="h-3 w-3" aria-hidden />
                  {i === crumbs.length - 1 ? (
                    <span aria-current="page" className="text-mute">
                      {c.label}
                    </span>
                  ) : (
                    <Link href={c.href} className="hover:text-bone">
                      {c.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className={aside ? "grid gap-12 lg:grid-cols-12 lg:items-end" : ""}>
          <div className={aside ? "lg:col-span-7" : "max-w-5xl"}>
            <Reveal y={10}>
              <Eyebrow tc={tc}>{eyebrow}</Eyebrow>
            </Reveal>
            <h1 className="display text-balance mt-7 text-[clamp(2.6rem,7.4vw,6.6rem)]">
              <StaggerWords text={title} accent={accent} />
            </h1>
            {intro && (
              <Reveal delay={0.25} className="mt-8 max-w-2xl">
                <div className="text-pretty text-lg leading-relaxed text-mute sm:text-xl">{intro}</div>
              </Reveal>
            )}
            {actions && (
              <Reveal delay={0.35} className="mt-10 flex flex-col gap-3 sm:flex-row">
                {actions}
              </Reveal>
            )}
          </div>
          {aside && (
            <Reveal delay={0.3} className="lg:col-span-5">
              {aside}
            </Reveal>
          )}
        </div>
      </Container>
    </section>
  );
}
