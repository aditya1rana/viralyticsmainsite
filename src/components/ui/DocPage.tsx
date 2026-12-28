import type { ReactNode } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { PageHero } from "./PageHero";
import { Container } from "./Section";
import { site } from "@/lib/site";

/**
 * Long-form layout for legal, trust and documentation pages:
 * sticky table of contents + readable prose column.
 */
export function DocPage({
  eyebrow,
  title,
  intro,
  updated,
  toc,
  children,
  crumbs,
  related,
  aside,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  updated?: string;
  toc: { id: string; label: string }[];
  children: ReactNode;
  crumbs?: { label: string; href: string }[];
  related?: { label: string; href: string }[];
  /** Shown beside the title (clips, for the guides). */
  aside?: ReactNode;
}) {
  return (
    <>
      <PageHero
        eyebrow={eyebrow}
        title={title}
        intro={intro}
        crumbs={crumbs ?? [{ label: title, href: "#" }]}
        aside={aside}
      />
      <Container className="py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-28">
              {updated && (
                <p className="label mb-6 text-dim">
                  Last updated <span className="text-mute">{updated}</span>
                </p>
              )}
              {toc.length > 0 && (
                <nav aria-label="On this page">
                  <p className="label text-dim">On this page</p>
                  <ol className="mt-4 border-l border-line">
                    {toc.map((t) => (
                      <li key={t.id}>
                        <a
                          href={`#${t.id}`}
                          className="-ml-px flex min-h-11 items-center border-l border-transparent pl-4 text-[0.95rem] lg:min-h-8 lg:text-[0.92rem] text-mute transition-colors hover:border-signal hover:text-bone"
                        >
                          {t.label}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
              {related && related.length > 0 && (
                <div className="mt-10">
                  <p className="label text-dim">Related</p>
                  <ul className="mt-2">
                    {related.map((r) => (
                      <li key={r.href}>
                        <Link href={r.href} className="group inline-flex min-h-11 items-center text-[0.95rem] text-mute transition-colors hover:text-bone lg:min-h-8 lg:text-[0.92rem]">
                          <span className="link-u">{r.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
          <article className="prose-vx min-w-0 max-w-3xl lg:col-span-8 lg:col-start-5">
            {children}
            <div className="!mt-16 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="!m-0 text-[0.95rem]">Questions about this page?</p>
              <a
                href={`mailto:${site.email}`}
                className="group inline-flex items-center gap-2 !text-bone !no-underline hover:!text-ember"
              >
                <Mail className="h-4 w-4 transition-transform group-hover:-rotate-12" /> <span className="link-u">{site.email}</span>
              </a>
            </div>
          </article>
        </div>
      </Container>
    </>
  );
}
