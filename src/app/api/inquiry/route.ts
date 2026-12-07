import { type NextRequest, NextResponse } from "next/server";
import { saveInquiry } from "@/lib/server/inquiries";
import { browserCode, RETURNING_COOKIE } from "@/lib/server/visits";

/** Saves a contact-form message for the admin's Inquiries page. The form emails it as well. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 20_000) return NextResponse.json({ ok: false }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!body || typeof body !== "object" || (body as Record<string, unknown>)._honey) return NextResponse.json({ ok: true });
  const saved = await saveInquiry(body as Record<string, unknown>, req.headers, browserCode(req.cookies.get(RETURNING_COOKIE)?.value));
  return NextResponse.json({ ok: saved }, { status: saved ? 200 : 422 });
}
