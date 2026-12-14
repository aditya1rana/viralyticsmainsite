import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { googleOAuth } from "@/lib/server/env";
import { safeNext, startSession } from "@/lib/server/session";
import { redirectUri } from "@/lib/server/oauth";
import { reportError } from "@/lib/server/notify";
import { GOOGLE_PREFIX } from "@/lib/identity";

type GoogleProfile = { sub?: string; name?: string; given_name?: string; picture?: string; email?: string; email_verified?: boolean };

const fail = (req: NextRequest, code: string) => NextResponse.redirect(new URL(`/login?error=google-${code}`, req.url));

/** A handle for the account: the email's name part, the way the dashboard shows @usernames. */
function handleFrom(p: GoogleProfile) {
  const fromEmail = (p.email ?? "").split("@")[0].toLowerCase().replace(/[^a-z0-9._]/g, "");
  const fromName = (p.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return (fromEmail || fromName || "clipper").slice(0, 32);
}

/** Sign-in broke on Google's side or ours: the member gets the plain message, the admins get why. */
async function broke(req: NextRequest, code: string, why: string, res?: Response) {
  const body = res ? ` (HTTP ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)})` : "";
  await reportError("Signing in with Google", new Error(`${why}${body}`), null);
  return fail(req, code);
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
  if (!tokenRes.ok) return broke(req, "token", "Google refused the sign-in code", tokenRes);
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) return broke(req, "token", "Google sent no access token");

  const meRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!meRes.ok) return broke(req, "profile", "Couldn't read the Google profile", meRes);
  const me = (await meRes.json()) as GoogleProfile;
  // Google's account id is the stable key; an email can change hands or be renamed.
  if (me.email_verified === false) return fail(req, "email");
  if (!me.sub || !/^\d{5,30}$/.test(me.sub)) return broke(req, "profile", `Google sent an account id we don't recognise: ${String(me.sub).slice(0, 40)}`);

  const id = `${GOOGLE_PREFIX}${me.sub}`;
  const globalName = me.name?.trim() || me.given_name?.trim() || null;
  const avatarUrl = me.picture || null;
  await db.user.upsert({
    where: { id },
    update: { globalName, avatarUrl },
    create: { id, username: handleFrom(me), globalName, avatarUrl, accountCreatedAt: new Date() },
  });

  // Where updates go for a member without Discord (approvals, clip reviews, payouts). Never blocks sign-in:
  // if the address can't be saved, they simply get no emails until next time.
  if (me.email) {
    const email = me.email.trim().toLowerCase();
    await db.userEmail
      .upsert({ where: { userId: id }, update: { email }, create: { userId: id, email } })
      .catch((err) => console.warn("[auth] couldn't save the Google email", err));
  }

  await startSession(id, req.headers);
  const res = NextResponse.redirect(new URL(safeNext(saved.next), req.url));
  res.cookies.delete({ name: "vx_oauth", path: "/api/auth" });
  return res;
}
