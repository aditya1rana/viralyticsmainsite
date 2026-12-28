import { site } from "@/lib/site";

/** Structured data for search engines and AI answer engines. `<` is escaped so text can't end the script tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const abs = (path: string) => (path === "/" ? site.url : `${site.url}${path}`);

/** The company, described once in the root layout. Everything else points at it by this id. */
export const ORG_ID = `${site.url}/#organization`;
const SITE_ID = `${site.url}/#website`;
const org = { "@id": ORG_ID };

/**
 * Who Viralytics is. Several unrelated things share the name, so this says which one this is.
 * Add profile links (LinkedIn, Instagram, Clutch…) to `site.profiles` as they are created.
 */
export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: site.name,
      url: site.url,
      email: site.email,
      slogan: site.tagline,
      description: site.description,
      disambiguatingDescription: "A short-form video clipping agency. Not related to Viralytics Limited, the Australian biotechnology company Merck acquired in 2018.",
      logo: { "@type": "ImageObject", url: `${site.url}/icon.svg` },
      image: `${site.url}/opengraph-image`,
      founder: site.founders.map((name) => ({ "@type": "Person", name, jobTitle: "Co-founder", worksFor: org })),
      contactPoint: { "@type": "ContactPoint", contactType: "sales", email: site.email, url: abs("/contact"), availableLanguage: "English" },
      sameAs: [site.discordUrl, ...site.profiles],
      knowsAbout: ["clipping agency", "clipping campaigns", "content clipping", "podcast clipping", "short-form video", "TikTok", "Instagram Reels", "YouTube Shorts", "creator marketing"],
    },
    { "@type": "WebSite", "@id": SITE_ID, name: site.name, url: site.url, inLanguage: "en", publisher: org },
  ],
};

/** A FAQPage from question-and-answer pairs that are also shown on the page. */
export const faqJsonLd = (items: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

/** The breadcrumb trail shown at the top of the page, Home included. */
export const breadcrumbJsonLd = (crumbs: { label: string; href: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ label: "Home", href: "/" }, ...crumbs].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: abs(c.href) })),
});

/** One thing Viralytics does, for one kind of client or on one platform. */
export const serviceJsonLd = ({ name, type, description, path, audience }: { name: string; type: string; description: string; path: string; audience?: string }) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  name,
  serviceType: type,
  description,
  url: abs(path),
  provider: org,
  ...(audience ? { audience: { "@type": "Audience", audienceType: audience } } : {}),
});

/** A guide or a case study. Dates are the real ones shown on the page. */
export const articleJsonLd = ({ headline, description, path, published, updated, image }: { headline: string; description: string; path: string; published?: string; updated?: string; image?: string }) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline,
  description,
  mainEntityOfPage: abs(path),
  image: abs(image ?? "/opengraph-image"),
  ...(published ? { datePublished: published, dateModified: updated ?? published } : {}),
  inLanguage: "en",
  author: { "@type": "Organization", name: site.name, url: site.url, "@id": ORG_ID },
  publisher: org,
});
