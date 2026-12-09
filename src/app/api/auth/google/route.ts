import { type NextRequest, NextResponse } from "next/server";
import { googleOAuth } from "@/lib/server/env";
import { safeNext } from "@/lib/server/session";
import { redirectUri } from "@/lib/server/oauth";

/** Starts Google sign-in, for clippers without Discord. */
export function GET(req: NextRequest) {
  const { clientId } = googleOAuth();
  if (!clientId) return NextResponse.redirect(new URL("/login?error=config", req.url));

  const state = crypto.randomUUID();
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri(req, "google"),
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set("vx_oauth", JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 600,
  });
  return res;
}
