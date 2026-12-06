import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { isDevLogin } from "@/lib/server/env";
import { safeNext, startSession } from "@/lib/server/session";

/** Local preview only: sign in as a seeded user without Discord. 404 everywhere else. */
export async function GET(req: NextRequest) {
  if (!isDevLogin()) return new NextResponse(null, { status: 404 });
  const id = req.nextUrl.searchParams.get("as") ?? "";
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return new NextResponse("No seeded user with that id.", { status: 404 });
  await startSession(user.id, req.headers);
  return NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get("next")), req.url));
}
