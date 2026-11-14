import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Keep links to the previous site's pages working.
  async redirects() {
    return [
      { source: "/book-a-campaign", destination: "/contact", permanent: true },
      { source: "/book-a-campaign/:path*", destination: "/contact", permanent: true },
      { source: "/media-kit.html", destination: "/services", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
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
