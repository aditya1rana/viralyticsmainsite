
// Lets clippers install the dashboard as an app (Add to Home Screen / Install). Linked only from the
// dashboard pages, so it opens straight into the dashboard on the clipper address.
export function GET() {
  const manifest = {
    name: "Viralytics Earn",
    short_name: "Viralytics",
    description: "Your clips, views and payouts on Viralytics.",
    id: "/app",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#080808",
    theme_color: "#080808",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Submit a clip", url: "/app/clips" },
      { name: "Discover campaigns", url: "/app/discover" },
      { name: "Payouts", url: "/app/payouts" },
    ],
    categories: ["business", "productivity"],
    lang: "en",
  };
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } });
}
