import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json(
    { status: "ok", service: "viralytics-web", time: new Date().toISOString() },
    { headers: { "cache-control": "no-store" } },
  );
}
