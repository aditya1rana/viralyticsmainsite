import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/**
 * What the browser may load. Scripts and styles come from this site only (inline is needed for
 * Next's own bootstrap and the lite-mode script; nonces would make every page dynamic). Images may
 * come from any https host, for Discord avatars and video thumbnails. The contact form posts to
 * formsubmit.co. Clip analytics upload to and play from Cloudflare R2 (signed links). No site may put
 * these pages in a frame, and no plugins run.
 */
const R2 = "https://*.r2.cloudflarestorage.com";
const csp = [
  "default-src 'self'",
  // In development Vercel Analytics loads its debug script from its CDN; in production it's served from this site.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  `media-src 'self' blob: ${R2}`,
  "font-src 'self' data:",
  `connect-src 'self' https://formsubmit.co ${R2}${dev ? " ws: wss:" : ""}`,
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/** Signed-in areas never show up in search results. */
const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Don't announce the framework, and never publish source maps of the browser code.
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Reel clips and posters are named by clip id and never change in place (a new clip gets a
      // new file), so browsers and the CDN keep them for a year instead of fetching them on every
      // visit. Replacing a file under the same name would need a new name to show up.
      { source: "/reels/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      ...["/admin", "/admin/:path*", "/client", "/client/:path*", "/app", "/app/:path*", "/login"].map((source) => ({ source, headers: noIndex })),
    ];
  },
  // Campaign photos are served from Vercel Blob. One format and a month-long cache keep resized
  // copies within the free plan's image allowance: each photo is resized once per size, not daily.
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 2_678_400,
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/campaigns/**" }],
  },
  experimental: {
    // Campaign photo uploads go through a server action; photos are capped at 4 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
    // Keep visited dashboard pages for 30 seconds, so going back and forth between them is instant
    // instead of a round trip to Sydney each time. Saving anything refreshes the page regardless.
    staleTimes: { dynamic: 30 },
  },
  // Keep links to the previous site's pages working.
  async redirects() {
    return [
      { source: "/book-a-campaign", destination: "/contact", permanent: true },
      { source: "/book-a-campaign/:path*", destination: "/contact", permanent: true },
      { source: "/media-kit.html", destination: "/services", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
      // The brand site's page for clippers is now the clipper side itself.
      { source: "/clippers", destination: "/earn", permanent: true },
      // Admin "Clippers" became "Users" (everyone, not only people with clips).
      { source: "/admin/clippers", destination: "/admin/users", permanent: true },
      { source: "/admin/clippers/:id", destination: "/admin/users/:id", permanent: true },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
