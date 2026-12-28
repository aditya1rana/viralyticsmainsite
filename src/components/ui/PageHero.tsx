import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Reveal, StaggerWords } from "./Reveal";
import { Container, Eyebrow } from "./Section";
import { JsonLd, breadcrumbJsonLd } from "@/components/JsonLd";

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
    <section className="relative isolate overflow-hidden border-b border-line pb-12 pt-[108px] sm:pb-24 sm:pt-[170px]">
      <div aria-hidden className="glow absolute -top-40 left-[10%] -z-10 h-[420px] w-[720px]" style={{ "--glow": "rgb(255 90 31 / 0.11)", "--soft": "120px" } as CSSProperties} />
      {crumbs && !crumbs.some((c) => c.href === "#") && <JsonLd data={breadcrumbJsonLd(crumbs)} />}
      <Container>
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-6 sm:mb-8">
            <ol className="label flex flex-wrap items-center gap-2 text-dim">
              <li>
                <Link href="/" className="-my-3 inline-flex min-h-11 items-center pr-1 transition-colors hover:text-bone">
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
                    <Link href={c.href} className="-my-3 inline-flex min-h-11 items-center px-1 transition-colors hover:text-bone">
                      {c.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className={aside ? "grid gap-14 lg:grid-cols-12 lg:items-center lg:gap-10" : ""}>
          <div className={aside ? "lg:col-span-7" : "max-w-5xl"}>
            <Reveal y={10} load>
              <Eyebrow tc={tc}>{eyebrow}</Eyebrow>
            </Reveal>
            <h1
              className={`display text-balance mt-7 ${aside ? "text-[clamp(2.5rem,5.4vw,5rem)]" : "text-[clamp(2.6rem,7.4vw,6.6rem)]"}`}
            >
              <StaggerWords text={title} accent={accent} load />
            </h1>
            {intro && (
              <Reveal delay={0.25} className="mt-8 max-w-2xl" load>
                <div className="text-pretty text-lg leading-relaxed text-mute sm:text-xl">{intro}</div>
              </Reveal>
            )}
            {actions && (
              <Reveal delay={0.35} className="mt-10 flex flex-col gap-3 sm:flex-row" load>
                {actions}
              </Reveal>
            )}
          </div>
          {aside && (
            <Reveal delay={0.3} className="lg:col-span-5" load>
              {aside}
            </Reveal>
          )}
        </div>
      </Container>
    </section>
  );
}
