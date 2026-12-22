import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { SignJWT } from "jose";
import { SESSION_COOKIE as COOKIE, readSessionToken, sessionSecret as secret, type SessionClaims } from "./sessionToken";
import { clientFrom, endLogin, recordLogin, renewLogin } from "./logins";

/** How long the sign-in cookie lasts after the last visit that renewed it. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
/** A cookie older than this is reissued on the next visit, so people who keep coming back stay signed in. */
const RENEW_AFTER = 60 * 60 * 24; // 1 day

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
  await setSessionCookie(userId, Math.floor(Date.now() / 1000), loginId);
}

/** Signs and sets the session cookie for another 30 days. */
async function setSessionCookie(userId: string, signedInAt: number, loginId: string | null) {
  const jwt = new SignJWT({ auth_time: signedInAt })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`);
  if (loginId) jwt.setJti(loginId);
  (await cookies()).set(COOKIE, await jwt.sign(secret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/**
 * Pushes a valid cookie's expiry 30 days out once it is a day old, keeping the original Discord
 * sign-in time and record. Returns whether it renewed.
 */
export async function renewSession() {
  const session = await readSessionToken((await cookies()).get(COOKIE)?.value);
  if (!session || Date.now() / 1000 - session.issuedAt < RENEW_AFTER) return false;
  await setSessionCookie(session.userId, session.signedInAt, session.loginId);
  if (session.loginId) await renewLogin(session.loginId, new Date(Date.now() + SESSION_MAX_AGE * 1000));
  return true;
}

export async function endSession() {
  const jar = await cookies();
  const session = await readSessionToken(jar.get(COOKIE)?.value);
  if (session?.loginId) await endLogin(session.loginId);
  jar.delete(COOKIE);
}

/**
 * Only same-site paths are allowed as a post-login destination. The value is resolved the way the browser
 * will resolve it and must stay on this site: checking the text alone isn't enough, because URL parsing drops
 * tabs and new lines, so "/<tab>/evil.com" reads as a path here and as another site there.
 */
export function safeNext(value: unknown, fallback = "/app") {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  const base = "https://same-site.invalid";
  try {
    const url = new URL(value, base);
    if (url.origin !== base || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
