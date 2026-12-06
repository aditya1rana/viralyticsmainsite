import { db } from "@/lib/server/db";
import { getClientViewer } from "@/lib/server/clients";
import { platformInfo, type PlatformKey } from "@/lib/platforms";

/** Every video in one of the client's campaigns as a CSV, the same columns as the bot's export. */
export async function GET(_: Request, ctx: RouteContext<"/client/campaigns/[id]/export">) {
  const client = await getClientViewer();
  const { id } = await ctx.params;
  if (!client || !client.campaignIds.includes(id)) return new Response("Not found", { status: 404 });
  const c = await db.campaign.findUnique({ where: { id }, select: { name: true } });
  if (!c) return new Response("Not found", { status: 404 });
  const subs = await db.submission.findMany({
    where: { campaignId: id, status: { not: "DELETED" } },
    orderBy: { viewsCount: "desc" },
    select: { platform: true, originalUrl: true, viewsCount: true, likesCount: true, status: true, creatorHandle: true, createdAt: true },
  });
  // Quote every cell and defuse spreadsheet formulas (=, +, -, @).
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [
    ["Platform", "Video URL", "Creator handle", "Views", "Likes", "Status", "Submitted"],
    ...subs.map((s) => [platformInfo[s.platform as PlatformKey].label, s.originalUrl, s.creatorHandle ?? "", s.viewsCount, s.likesCount, s.status.toLowerCase(), s.createdAt.toISOString().slice(0, 10)]),
  ];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const name = c.name.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "campaign";
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}-videos.csv"`, "Cache-Control": "private, no-store" },
  });
}
