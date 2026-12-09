import "server-only";
import { createHmac } from "node:crypto";
import { jwtVerify } from "jose";
import { isAdminId } from "./env";
import { isAccountId } from "@/lib/identity";

/** Name of the signed sign-in cookie. */
export const SESSION_COOKIE = "vx_session";

/**
 * How long a sign-in counts for the admin area. The cookie itself lasts 30 days for clippers; the
 * admin has to have signed in with Discord within this window, so an old or copied cookie can't
 * open the dashboard.
 */
const ADMIN_SESSION_SECONDS = 24 * 60 * 60;

/**
 * `issuedAt` is when this cookie was last issued; renewing moves it. `signedInAt` is when the person
 * last signed in with Discord, carried across renewals (the admin window counts from it). `loginId`
 * names the sign-in record; cookies from before sign-ins were recorded have none.
 */
export type SessionClaims = { userId: string; issuedAt: number; signedInAt: number; loginId: string | null };

export function sessionSecret() {
  const value = String(process.env.SESSION_SECRET ?? "");
  if (value.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  return new TextEncoder().encode(value);
}

/** The Discord user id and sign-in time in a signed, unexpired session token, or null for anything else. */
export async function readSessionToken(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || !isAccountId(payload.sub) || typeof payload.iat !== "number") return null;
    const signedInAt = typeof payload.auth_time === "number" ? payload.auth_time : payload.iat;
    return { userId: payload.sub, issuedAt: payload.iat, signedInAt, loginId: typeof payload.jti === "string" ? payload.jti : null };
  } catch {
    return null;
  }
}

export type AdminAccess = "admin" | "stale" | "none";

/** "admin" for the admin signed in within the window, "stale" for the admin's older sign-in, else "none". */
export function adminAccess(session: SessionClaims | null): AdminAccess {
  if (!session || !isAdminId(session.userId)) return "none";
  return Date.now() / 1000 - session.signedInAt < ADMIN_SESSION_SECONDS ? "admin" : "stale";
}

/** The key the proxy sends with crawler visits to /api/v/bot, so nobody else can post fake ones. */
export const botKey = () => createHmac("sha256", sessionSecret()).update("bot-visits").digest("hex");

/** Where a stale admin goes: straight back through Discord, then to the page they asked for. */
export const adminSignInPath = (next: string) => `/api/auth/discord?next=${encodeURIComponent(next)}`;
