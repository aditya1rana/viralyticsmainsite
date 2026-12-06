import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { SignJWT } from "jose";
import { SESSION_COOKIE as COOKIE, readSessionToken, sessionSecret as secret, type SessionClaims } from "./sessionToken";

const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Who is signed in and when they signed in, from the session cookie. */
export async function readSession(): Promise<SessionClaims | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  // Checking expiry reads the clock, so this must run per request, never in a prerender.
  await connection();
  return readSessionToken(token);
}

export async function startSession(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(value: unknown, fallback = "/app") {
  const s = typeof value === "string" ? value : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}
