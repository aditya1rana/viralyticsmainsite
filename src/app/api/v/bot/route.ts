import { timingSafeEqual } from "node:crypto";
import { type NextRequest } from "next/server";
import { recordBot } from "@/lib/server/visits";
import { botKey } from "@/lib/server/sessionToken";

/** Crawler visits, posted by the proxy with the internal key. */
export async function POST(req: NextRequest) {
  const given = Buffer.from(req.headers.get("x-vx-key") ?? "");
  const want = Buffer.from(botKey());
  if (given.length !== want.length || !timingSafeEqual(given, want)) return new Response(null, { status: 404 });
  const b = (await req.json().catch(() => null)) as { bot?: unknown; host?: unknown; path?: unknown; country?: unknown } | null;
  if (b && typeof b.bot === "string" && typeof b.host === "string" && typeof b.path === "string") {
    await recordBot(b.bot, b.host, b.path, typeof b.country === "string" && /^[A-Z]{2}$/.test(b.country) ? b.country : null);
  }
  return new Response(null, { status: 204 });
}
