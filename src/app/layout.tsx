import type { Metadata, Viewport } from "next";
import { Archivo, Geist_Mono, Instrument_Sans } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DiscordLive } from "@/components/DiscordLive";
import { site } from "@/lib/site";
import { LITE_SCRIPT } from "@/lib/liteScript";
import { AnimationGate } from "@/components/AnimationGate";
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
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} ${instrument.variable} ${geistMono.variable} antialiased`}>
      <body className="grain flex min-h-dvh flex-col">
        {/* Decide lite mode before first paint so phones never start the heavy effects. */}
        <script dangerouslySetInnerHTML={{ __html: LITE_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <Header discord={<DiscordLive />} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <AnimationGate />
      </body>
    </html>
  );
}
