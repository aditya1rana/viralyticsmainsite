import { type NextRequest, NextResponse } from "next/server";
import { discordOAuth } from "@/lib/server/env";
import { safeNext } from "@/lib/server/session";
import { redirectUri } from "@/lib/server/oauth";

export function GET(req: NextRequest) {
  const { clientId } = discordOAuth();
  if (!clientId) return NextResponse.redirect(new URL("/login?error=config", req.url));

  const state = crypto.randomUUID();
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const url = new URL("https://discord.com/oauth2/authorize");
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri(req),
    // guilds.members.read lets us confirm the user is in the Viralytics server.
    scope: "identify guilds.members.read",
    state,
    prompt: "none",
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
