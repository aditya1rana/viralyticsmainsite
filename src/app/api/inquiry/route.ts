import { type NextRequest, NextResponse } from "next/server";
import { saveInquiry, tooManyInquiries } from "@/lib/server/inquiries";
import { sameSite } from "@/lib/server/sameSite";
import { browserCode, RETURNING_COOKIE } from "@/lib/server/visits";

/**
 * Saves a contact-form message for the admin's Inquiries page. The form emails it as well. Every saved
 * message also DMs the admins, so posts from other sites are refused and each sender has a limit.
 */
export async function POST(req: NextRequest) {
  if (!sameSite(req)) return NextResponse.json({ ok: false }, { status: 403 });
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return NextResponse.json({ ok: false }, { status: 413 });
  const raw = await req.text();
  if (raw.length > 20_000) return NextResponse.json({ ok: false }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!body || typeof body !== "object" || (body as Record<string, unknown>)._honey) return NextResponse.json({ ok: true });
  if (await tooManyInquiries(req.headers)) return NextResponse.json({ ok: false }, { status: 429 });
  const saved = await saveInquiry(body as Record<string, unknown>, req.headers, browserCode(req.cookies.get(RETURNING_COOKIE)?.value));
  return NextResponse.json({ ok: saved }, { status: saved ? 200 : 422 });
}
