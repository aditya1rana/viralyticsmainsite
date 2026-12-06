import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { site } from "@/lib/site";
import { LITE_SCRIPT } from "@/lib/liteScript";
import "./globals.css";

// Funnel Display for headlines and numbers, Funnel Sans for everything else: one family, so the
// brand site and the clipper dashboard read as the same product.
const display = Funnel_Display({
  variable: "--font-display-face",
  subsets: ["latin"],
  display: "swap",
});

const text = Funnel_Sans({
  variable: "--font-text",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Viralytics — Short-form clipping & creator-powered distribution",
    template: "%s · Viralytics",
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "clipping agency",
    "content clipping",
    "short-form distribution",
    "Instagram Reels",
    "TikTok",
    "YouTube Shorts",
    "podcast clipping",
    "creator marketing",
    "reposting campaigns",
  ],
  openGraph: {
    type: "website",
    siteName: site.name,
    url: site.url,
    title: "Viralytics — Your content. Everywhere.",
    description: site.description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Viralytics — Your content. Everywhere.",
    description: site.description,
  },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#080808",
  colorScheme: "dark",
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.url,
  email: site.email,
  description: site.description,
  founder: site.founders.map((name) => ({ "@type": "Person", name })),
  sameAs: [site.discordUrl],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${text.variable} ${geistMono.variable} antialiased`}>
      <body className="grain flex min-h-dvh flex-col">
        {/* Decide lite mode before first paint so phones never start the heavy effects. */}
        <script dangerouslySetInnerHTML={{ __html: LITE_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        {/* Each section (brand site, clipper site, dashboards) brings its own header and footer. */}
        {children}
        <Analytics />
      </body>
    </html>
  );
}
