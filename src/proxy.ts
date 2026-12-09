import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { adminAccess, adminSignInPath, botKey, readSessionToken, SESSION_COOKIE } from "@/lib/server/sessionToken";
import { botName } from "@/lib/bots";
import { site } from "@/lib/site";

// host -> its role and the origin of the other half of its pair. The first host on each side of a
// pair is where the other side sends people.
type Route = { role: "brand" | "earn"; other: string };
const ROUTES = new Map<string, Route>();
for (const pair of site.hostPairs) {
  for (const host of pair.brand) ROUTES.set(host, { role: "brand", other: `https://${pair.earn[0]}` });
  for (const host of pair.earn) ROUTES.set(host, { role: "earn", other: `https://${pair.brand[0]}` });
}

/** Paths that belong to the clipper side: the earn page, dashboard, admin, sign-in and its API. */
const isClipperPath = (path: string) => /^\/(earn|app|admin|login)(\/|$)/.test(path) || path.startsWith("/api/auth/");
/** Generated files both addresses serve as their own (paths without a file extension reach the proxy). */
const SHARED_PATHS = new Set(["/apple-icon"]);

/**
 * Splits one deployment across the address pairs in site.hostPairs: clippers get viralytics.online
 * (or viralytics-earn.vercel.app), brands get brands.viralytics.online (or
 * viralyticsmainsite.vercel.app). Retired hosts in site.movedHosts redirect to their new address.
 * Any other host (previews, localhost) serves everything as is.
 * Then gates /admin: anything without the admin's signed session gets the site's 404 before admin
 * code runs, and the admin's sign-in older than a day goes back through Discord. Pages, the layout
 * and every server action still check on their own.
 */
export async function proxy(req: NextRequest, event: NextFetchEvent) {
  const res = await route(req);
  // Search and AI crawlers don't run the page's tracker, so their page fetches are recorded here,
  // after the response, for the admin's visitor stats.
  const bot = botName(req.headers.get("user-agent") ?? "");
  if (bot && res.status < 300 && !req.nextUrl.pathname.startsWith("/api/")) {
    const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
    event.waitUntil(
      fetch(new URL("/api/v/bot", req.url), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-vx-key": botKey() },
        body: JSON.stringify({ bot, host, path: req.nextUrl.pathname, country: req.headers.get("x-vercel-ip-country") }),
      }).catch(() => {}),
    );
  }
  return res;
}

async function route(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const path = req.nextUrl.pathname;
  const search = req.nextUrl.search;

  const moved = site.movedHosts[host];
  if (moved) return NextResponse.redirect(new URL(path + search, `https://${moved}`), 308);

  const route = ROUTES.get(host);
  if (route?.role === "brand" && isClipperPath(path)) {
    return NextResponse.redirect(new URL((path === "/earn" ? "/" : path) + search, route.other), 308);
  }
  if (route?.role === "earn") {
    if (path === "/") return NextResponse.rewrite(new URL("/earn" + search, req.url));
    // The clipper address has its own robots.txt, sitemap and llms.txt, describing its own pages.
    if (path === "/robots.txt" || path === "/sitemap.xml" || path === "/llms.txt") return NextResponse.rewrite(new URL("/earn" + path, req.url));
    if (!isClipperPath(path) && !path.startsWith("/api/") && !SHARED_PATHS.has(path)) return NextResponse.redirect(new URL(path + search, route.other), 308);
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    const access = adminAccess(await readSessionToken(req.cookies.get(SESSION_COOKIE)?.value));
    if (access === "stale") return NextResponse.redirect(new URL(adminSignInPath(path + search), req.url));
    if (access !== "admin") return NextResponse.rewrite(new URL("/not-found-admin", req.url), { status: 404 });
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }
  return NextResponse.next();
}

// Every page, sign-in route, robots.txt and the sitemap. Build assets, other static files and the API
// routes the proxy has nothing to do for (the tracker, admin counts, health) skip it, so each of
// those requests is one invocation instead of two.
export const config = { matcher: ["/((?!_next/static|_next/image|api/(?!auth/)|.*\\.[a-zA-Z0-9]+$).*)", "/robots.txt", "/sitemap.xml", "/llms.txt"] };
