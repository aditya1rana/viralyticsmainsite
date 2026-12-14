import { timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { pauseSpentCampaigns, remindPendingAnalytics, remindPendingClips, weeklyDigest } from "@/lib/server/dailyJobs";
import { reportError } from "@/lib/server/notify";

// Run once a day by Vercel Cron (vercel.json). Vercel sends CRON_SECRET as a bearer token; without
// that setting the route refuses every call, so nobody else can trigger the jobs.
function authorized(req: NextRequest) {
  const secret = String(process.env.CRON_SECRET ?? "");
  if (secret.length < 16) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return given.length === want.length && timingSafeEqual(given, want);
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return new NextResponse(null, { status: 401 });
  const results: Record<string, unknown> = {};
  // Each job on its own: one failing doesn't stop the others.
  const jobs: [string, () => Promise<unknown>][] = [
    ["pending", remindPendingClips],
    ["analytics", remindPendingAnalytics],
    ["budgets", pauseSpentCampaigns],
    ...(new Date().getUTCDay() === 1 ? ([["digest", weeklyDigest]] as [string, () => Promise<unknown>][]) : []),
  ];
  for (const [name, job] of jobs) {
    try {
      results[name] = await job();
    } catch (err) {
      results[name] = "failed";
      await reportError(`The daily job "${name}"`, err, null);
    }
  }
  return NextResponse.json(results);
}
