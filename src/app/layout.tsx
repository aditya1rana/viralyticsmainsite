import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Archivo, Geist_Mono, Instrument_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Track } from "@/components/Track";
import { SideCurtain } from "@/components/layout/SideCurtain";
import { RestLoops } from "@/components/ui/RestLoops";
import { site } from "@/lib/site";
import { LITE_SCRIPT } from "@/lib/liteScript";
import { JsonLd } from "@/components/JsonLd";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const instrument = Instrument_Sans({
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
  // Proves ownership to Google Search Console and Bing Webmaster Tools (paste each tool's HTML-tag
  // code into these settings in Vercel), and to ChatGPT for the site's business profile. Every page
  // inherits these.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: {
      "business-profile-verification": "OaFJSD7LfrJvK62CCr4cwQxDQHTGLve5AsGkoRGVGzs",
      ...(process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : {}),
    },
  },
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
  logo: `${site.url}/icon.svg`,
  founder: site.founders.map((name) => ({ "@type": "Person", name })),
  sameAs: [site.discordUrl],
  knowsAbout: ["content clipping", "short-form video", "TikTok", "Instagram Reels", "YouTube Shorts", "creator marketing", "clipping campaigns"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${archivo.variable} ${instrument.variable} ${geistMono.variable} antialiased`}>
      <body className="grain flex min-h-dvh flex-col">
        {/* Decide lite mode before first paint so phones never start the heavy effects. */}
        <script dangerouslySetInnerHTML={{ __html: LITE_SCRIPT }} />
        <JsonLd data={orgJsonLd} />
        {/* Each section (brand site, clipper site, dashboards) brings its own header and footer. */}
        {children}
        <Analytics />
        {/* The page path is request data on dynamic routes, so what reads it waits behind its own boundary. */}
        <Suspense fallback={null}>
          <Track />
          <RestLoops />
          <SideCurtain />
        </Suspense>
      </body>
    </html>
  );
}
