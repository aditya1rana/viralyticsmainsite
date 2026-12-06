import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { SignJWT } from "jose";
import { SESSION_COOKIE as COOKIE, readSessionToken, sessionSecret as secret, type SessionClaims } from "./sessionToken";
import { clientFrom, endLogin, recordLogin } from "./logins";

/** How long the sign-in cookie lasts. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Who is signed in and when they signed in, from the session cookie. */
export async function readSession(): Promise<SessionClaims | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  // Checking expiry reads the clock, so this must run per request, never in a prerender.
  await connection();
  return readSessionToken(token);
}

/**
 * Signs the user in: records the sign-in (ending the one whose cookie it replaces in this browser) and
 * sets the cookie, which carries the record's id so signing out can close it.
 */
export async function startSession(userId: string, headers: Headers) {
  const jar = await cookies();
  const previous = await readSessionToken(jar.get(COOKIE)?.value);
  const loginId = await recordLogin(userId, clientFrom(headers), new Date(Date.now() + SESSION_MAX_AGE * 1000), previous?.loginId ?? null);
  const jwt = new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuedAt().setExpirationTime(`${SESSION_MAX_AGE}s`);
  if (loginId) jwt.setJti(loginId);
  const token = await jwt.sign(secret());
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  const session = await readSessionToken(jar.get(COOKIE)?.value);
  if (session?.loginId) await endLogin(session.loginId);
  jar.delete(COOKIE);
}

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(value: unknown, fallback = "/app") {
  const s = typeof value === "string" ? value : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}
