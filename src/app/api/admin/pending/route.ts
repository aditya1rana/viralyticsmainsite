import { requireAdmin } from "@/lib/server/auth";
import { pendingCounts } from "@/lib/server/admin";

/** What's waiting for the admin, for the badges in the admin menu. Everyone else gets a 404. */
export async function GET() {
  await requireAdmin();
  return Response.json(await pendingCounts(), { headers: { "cache-control": "no-store" } });
}
