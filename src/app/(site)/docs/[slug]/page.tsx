import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DocPage } from "@/components/ui/DocPage";
import { docs, getDoc } from "@/content/docs";
import { pageMeta } from "@/lib/seo";

// Every slug is prerendered from generateStaticParams, so a blocking navigation is instant in practice.
export const instant = false;

export async function generateStaticParams() {
  return docs.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = getDoc(slug);
  if (!d) return {};
  return pageMeta({ title: d.seo?.title ?? d.title, description: d.seo?.description ?? d.description, path: `/docs/${d.slug}` });
}

export default async function DocArticle({ params }: PageProps<"/docs/[slug]">) {
  const { slug } = await params;
  const d = getDoc(slug);
  if (!d) notFound();
  const i = docs.findIndex((x) => x.slug === d.slug);
  const prev = docs[i - 1];
  const next = docs[i + 1];

  return (
    <DocPage
      eyebrow={`Docs · ${d.category}`}
      title={d.title}
      intro={d.description}
      crumbs={[
        { label: "Docs", href: "/docs" },
        { label: d.title, href: `/docs/${d.slug}` },
      ]}
      toc={d.sections.map((s) => ({ id: s.id, label: s.title }))}
      related={docs.filter((x) => x.slug !== d.slug && x.category === d.category).map((x) => ({ label: x.title, href: `/docs/${x.slug}` }))}
    >
      {d.sections.map((s, k) => (
        <section key={s.id} className="!mt-0">
          <h2 id={s.id} className={k === 0 ? "!mt-0" : undefined}>
            {s.title}
          </h2>
          <div className="mt-4 space-y-4">{s.body}</div>
        </section>
      ))}
      <nav className="!mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2" aria-label="Docs pagination">
        {prev ? (
          <Link href={`/docs/${prev.slug}`} className="!no-underline group block py-2">
            <span className="label flex items-center gap-2 text-dim transition-colors group-hover:text-signal">
              <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-1" /> Previous
            </span>
            <span className="link-u mt-2 inline-block text-lg text-bone">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/docs/${next.slug}`} className="!no-underline group block py-2 text-right">
            <span className="label flex items-center justify-end gap-2 text-dim transition-colors group-hover:text-signal">
              Next <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="link-u mt-2 inline-block text-lg text-bone">{next.title}</span>
          </Link>
        )}
      </nav>
    </DocPage>
  );
}
