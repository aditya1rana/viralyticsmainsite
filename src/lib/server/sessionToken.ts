import "server-only";
import { jwtVerify } from "jose";

/** Name of the signed sign-in cookie. */
export const SESSION_COOKIE = "vx_session";

export function sessionSecret() {
  const value = String(process.env.SESSION_SECRET ?? "");
  if (value.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  return new TextEncoder().encode(value);
}

/** The Discord user id in a signed, unexpired session token, or null for anything else. */
export async function userIdFromSessionToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    return typeof payload.sub === "string" && /^\d{5,25}$/.test(payload.sub) ? payload.sub : null;
  } catch {
    return null;
  }
}
