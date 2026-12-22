import { randomBytes } from "node:crypto";
import { type NextRequest } from "next/server";
import { sameSite } from "@/lib/server/sameSite";
import { readSession } from "@/lib/server/session";
import { browserCode, RETURNING_COOKIE, recordBeacon } from "@/lib/server/visits";

/**
 * Messages from the site's own tracker: page views, time on a page being left, and clicks out of the
 * site. Sets the returning-visitor cookie (vx_b, a random code) when the browser hasn't got one. A bad
 * body is dropped quietly.
 */
export async function POST(req: NextRequest) {
  const res = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  // A random code for this browser, so a visitor who comes back on a later day is recognised.
  const kept = req.cookies.get(RETURNING_COOKIE)?.value;
  const browserId = browserCode(kept) ?? randomBytes(16).toString("base64url");
  if (browserId !== kept) res.headers.append("Set-Cookie", `${RETURNING_COOKIE}=${browserId}; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`);

  if (!sameSite(req) || Number(req.headers.get("content-length") ?? 0) > 2000) return res;
  const text = await req.text();
  if (text.length > 2000) return res;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return res;
  }
  if (!body || typeof body !== "object") return res;
  const session = await readSession();
  await recordBeacon(body as Record<string, unknown>, req.headers, session?.userId ?? null, browserId);
  return res;
}
