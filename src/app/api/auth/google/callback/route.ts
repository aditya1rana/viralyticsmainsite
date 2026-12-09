import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { googleOAuth } from "@/lib/server/env";
import { safeNext, startSession } from "@/lib/server/session";
import { redirectUri } from "@/lib/server/oauth";
import { GOOGLE_PREFIX } from "@/lib/identity";

type GoogleProfile = { sub?: string; name?: string; given_name?: string; picture?: string; email?: string; email_verified?: boolean };

const fail = (req: NextRequest, code: string) => NextResponse.redirect(new URL(`/login?error=google-${code}`, req.url));

/** A handle for the account: the email's name part, the way the dashboard shows @usernames. */
function handleFrom(p: GoogleProfile) {
  const fromEmail = (p.email ?? "").split("@")[0].toLowerCase().replace(/[^a-z0-9._]/g, "");
  const fromName = (p.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return (fromEmail || fromName || "clipper").slice(0, 32);
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  let saved: { state?: string; next?: string } = {};
  try {
    saved = JSON.parse(req.cookies.get("vx_oauth")?.value ?? "{}");
  } catch {
    /* treated as a missing state below */
  }
  if (params.get("error")) return fail(req, "denied");
  const code = params.get("code");
  if (!code || !saved.state || params.get("state") !== saved.state) return NextResponse.redirect(new URL("/login?error=state", req.url));

  const { clientId, clientSecret } = googleOAuth();
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(req, "google"),
    }),
    cache: "no-store",
  });
  if (!tokenRes.ok) return fail(req, "token");
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) return fail(req, "token");

  const meRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!meRes.ok) return fail(req, "profile");
  const me = (await meRes.json()) as GoogleProfile;
  // Google's account id is the stable key; an email can change hands or be renamed.
  if (!me.sub || !/^\d{5,30}$/.test(me.sub) || me.email_verified === false) return fail(req, "profile");

  const id = `${GOOGLE_PREFIX}${me.sub}`;
  const globalName = me.name?.trim() || me.given_name?.trim() || null;
  const avatarUrl = me.picture || null;
  await db.user.upsert({
    where: { id },
    update: { globalName, avatarUrl },
    create: { id, username: handleFrom(me), globalName, avatarUrl, accountCreatedAt: new Date() },
  });

  await startSession(id, req.headers);
  const res = NextResponse.redirect(new URL(safeNext(saved.next), req.url));
  res.cookies.delete({ name: "vx_oauth", path: "/api/auth" });
  return res;
}
