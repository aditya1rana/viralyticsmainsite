import { type NextRequest, NextResponse } from "next/server";
import { endSession } from "@/lib/server/session";

export async function POST(req: NextRequest) {
  await endSession();
  return NextResponse.redirect(new URL("/earn", req.url), { status: 303 });
}
