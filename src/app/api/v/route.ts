import { type NextRequest } from "next/server";
import { readSession } from "@/lib/server/session";
import { recordView } from "@/lib/server/visits";

const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/** Page views from the site's own tracker. No cookies are set; a bad body is dropped quietly. */
export async function POST(req: NextRequest) {
  const text = await req.text();
  if (text.length > 2000) return done();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return done();
  }
  const b = body as Record<string, unknown>;
  if (typeof b?.path !== "string") return done();
  const session = await readSession();
  await recordView(
    {
      path: b.path,
      ref: typeof b.ref === "string" ? b.ref.slice(0, 500) : "",
      entry: b.entry === true,
      utm: typeof b.utm === "string" && b.utm ? b.utm.slice(0, 60) : null,
    },
    req.headers,
    session?.userId ?? null,
  );
  return done();
}
