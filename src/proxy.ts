import { NextResponse, type NextRequest } from "next/server";
import { isAdminId } from "@/lib/server/env";
import { SESSION_COOKIE, userIdFromSessionToken } from "@/lib/server/sessionToken";
import { site } from "@/lib/site";

const BRAND = new URL(site.url);
const EARN = new URL(site.earnUrl);
// The brand site answers on the bare domain and www; the clipper side only on its subdomain.
const BRAND_HOSTS = new Set([BRAND.hostname, BRAND.hostname.replace(/^www\./, "")]);

/** Paths that belong to the clipper side: the earn page, dashboard, admin, sign-in and its API. */
const isClipperPath = (path: string) => /^\/(earn|app|admin|login)(\/|$)/.test(path) || path.startsWith("/api/auth/");

/**
 * Splits one deployment across two addresses: brands get viralytics.online, clippers get
 * earn.viralytics.online. Any other host (vercel.app, previews, localhost) serves everything as is.
 * Then gates /admin: anything without the admin's signed session gets the site's 404 before admin
 * code runs. Pages, the layout and every server action still check on their own.
 */
export async function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const path = req.nextUrl.pathname;
  const search = req.nextUrl.search;

  if (BRAND_HOSTS.has(host) && isClipperPath(path)) {
    return NextResponse.redirect(new URL((path === "/earn" ? "/" : path) + search, EARN), 308);
  }
  if (host === EARN.hostname) {
    if (path === "/") return NextResponse.rewrite(new URL("/earn" + search, req.url));
    if (!isClipperPath(path) && !path.startsWith("/api/")) return NextResponse.redirect(new URL(path + search, BRAND), 308);
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    const userId = await userIdFromSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
    if (!isAdminId(userId)) return NextResponse.rewrite(new URL("/not-found-admin", req.url), { status: 404 });
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }
  return NextResponse.next();
}

// Every page and route; static files and build assets skip the proxy.
export const config = { matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"] };
