import "server-only";
import { jwtVerify } from "jose";
import { isAdminId } from "./env";

/** Name of the signed sign-in cookie. */
export const SESSION_COOKIE = "vx_session";

/**
 * How long a sign-in counts for the admin area. The cookie itself lasts 30 days for clippers; the
 * admin has to have signed in with Discord within this window, so an old or copied cookie can't
 * open the dashboard.
 */
const ADMIN_SESSION_SECONDS = 24 * 60 * 60;

/** `loginId` names the sign-in record for this cookie; cookies from before sign-ins were recorded have none. */
export type SessionClaims = { userId: string; issuedAt: number; loginId: string | null };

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
    if (typeof payload.sub !== "string" || !/^\d{5,25}$/.test(payload.sub) || typeof payload.iat !== "number") return null;
    return { userId: payload.sub, issuedAt: payload.iat, loginId: typeof payload.jti === "string" ? payload.jti : null };
  } catch {
    return null;
  }
}

export type AdminAccess = "admin" | "stale" | "none";

/** "admin" for the admin signed in within the window, "stale" for the admin's older sign-in, else "none". */
export function adminAccess(session: SessionClaims | null): AdminAccess {
  if (!session || !isAdminId(session.userId)) return "none";
  return Date.now() / 1000 - session.issuedAt < ADMIN_SESSION_SECONDS ? "admin" : "stale";
}

/** Where a stale admin goes: straight back through Discord, then to the page they asked for. */
export const adminSignInPath = (next: string) => `/api/auth/discord?next=${encodeURIComponent(next)}`;
