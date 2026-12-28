import type { Metadata } from "next";
import { site } from "@/lib/site";

/** The share card every page uses unless its folder has its own `opengraph-image`. */
const CARD = { url: "/opengraph-image", width: 1200, height: 630, alt: "Viralytics, the clipping agency. Your content. Everywhere." };

/**
 * Title, description, canonical address and share tags for one page, so a link to it previews that page
 * and not the home page. `title` gets " · Viralytics" added unless `absolute` is set. Keep titles under
 * about 47 characters (60 with the name) and descriptions under about 155, or search results cut them.
 */
export function pageMeta({
  title,
  description,
  path,
  absolute = false,
  ownCard = false,
  article,
}: {
  title: string;
  description: string;
  path: string;
  absolute?: boolean;
  /** Set when the page's folder has its own `opengraph-image`. */
  ownCard?: boolean;
  article?: { published: string; updated: string };
}): Metadata {
  const shared = { title, description };
  const images = ownCard ? {} : { images: [CARD] };
  const base = { siteName: site.name, url: path, locale: "en_US", ...shared, ...images };
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: article ? { type: "article", publishedTime: article.published, modifiedTime: article.updated, ...base } : { type: "website", ...base },
    twitter: { card: "summary_large_image", ...shared, ...images },
  };
}
