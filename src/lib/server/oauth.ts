import "server-only";
import type { NextRequest } from "next/server";

/** Must match a redirect URL registered on the Discord application exactly. */
export function redirectUri(req: NextRequest) {
  const base = String(process.env.SITE_URL ?? "").trim() || req.nextUrl.origin;
  return `${base.replace(/\/$/, "")}/api/auth/discord/callback`;
}
