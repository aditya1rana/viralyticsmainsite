import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Campaign photos are served from Vercel Blob.
  images: {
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
      // The clipper side now lives at /earn (campaigns, sign-in and the clipper dashboard).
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
