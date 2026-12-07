import { NextResponse } from "next/server";
import { renewSession } from "@/lib/server/session";
import { renewClientSession } from "@/lib/server/clients";

/** Keeps an active person signed in: reissues their sign-in cookie (clipper or client) once it's a day old. */
export async function POST() {
  await Promise.all([renewSession(), renewClientSession()]);
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
