import "server-only";
import type { NextRequest } from "next/server";

/**
 * The login callback on the address the visitor is using. The login cookie only exists on the host
 * where sign-in started, so the callback must come back to that same host.
 * Each address the site is served on needs this URL registered on the Discord application.
 */
export function redirectUri(req: NextRequest) {
  return `${req.nextUrl.origin}/api/auth/discord/callback`;
}
