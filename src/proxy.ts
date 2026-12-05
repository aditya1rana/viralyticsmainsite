import { NextResponse, type NextRequest } from "next/server";
import { isAdminId } from "@/lib/server/env";
import { SESSION_COOKIE, userIdFromSessionToken } from "@/lib/server/sessionToken";

/**
 * First gate in front of /admin: anything without the admin's signed session gets the site's 404
 * before any admin code runs. Pages, the layout and every server action still check on their own.
 */
export async function proxy(req: NextRequest) {
  const userId = await userIdFromSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (isAdminId(userId)) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }
  return NextResponse.rewrite(new URL("/not-found-admin", req.url), { status: 404 });
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
