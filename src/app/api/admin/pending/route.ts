import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { pendingCounts } from "@/lib/server/admin";
import { NEW_SECTIONS, newCounts, type NewSection } from "@/lib/server/adminNew";

const DAY = 86_400_000;

/**
 * What's waiting for the admin, and what's new since they last opened each page (the times come from
 * their browser as ?accounts=…&logins=…&clippers=…, in milliseconds), for the admin menu's badges.
 * Everyone else gets a 404.
 */
export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  const now = Date.now();
  const since = Object.fromEntries(
    NEW_SECTIONS.map((k) => {
      const ms = Number(req.nextUrl.searchParams.get(k));
      // Never opened in this browser: count the last day.
      return [k, new Date(Number.isFinite(ms) && ms > 0 && ms <= now ? ms : now - DAY)];
    }),
  ) as Record<NewSection, Date>;
  const [waiting, fresh] = await Promise.all([pendingCounts(), newCounts(since, admin.id)]);
  return Response.json({ ...waiting, ...fresh }, { headers: { "cache-control": "no-store" } });
}
