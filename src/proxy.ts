import { NextResponse, type NextRequest } from "next/server";
import { adminAccess, adminSignInPath, readSessionToken, SESSION_COOKIE } from "@/lib/server/sessionToken";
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

/**
 * Splits one deployment across the address pairs in site.hostPairs: clippers get viralytics.online
 * (or viralytics-earn.vercel.app), brands get brands.viralytics.online (or
 * viralyticsmainsite.vercel.app). Retired hosts in site.movedHosts redirect to their new address.
 * Any other host (previews, localhost) serves everything as is.
 * Then gates /admin: anything without the admin's signed session gets the site's 404 before admin
 * code runs, and the admin's sign-in older than a day goes back through Discord. Pages, the layout
 * and every server action still check on their own.
 */
export async function proxy(req: NextRequest) {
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
    if (!isClipperPath(path) && !path.startsWith("/api/")) return NextResponse.redirect(new URL(path + search, route.other), 308);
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

// Every page and route; static files and build assets skip the proxy.
export const config = { matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"] };
