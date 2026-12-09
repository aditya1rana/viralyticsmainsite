import { getViewer } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";

/** One CSV cell: quoted when needed, and never read as a formula by a spreadsheet. */
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Every payout as a spreadsheet, optionally one status: /admin/payouts/export?status=PENDING. */
export async function GET(req: Request) {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return new Response("Not found", { status: 404 });
  const status = new URL(req.url).searchParams.get("status");
  const rows = await db.payout.findMany({
    where: { guildId: guildId(), ...(status && status !== "ALL" ? { status: status as "PENDING" } : {}) },
    orderBy: { createdAt: "desc" },
    include: { user: { select: { id: true, username: true, globalName: true } }, campaign: { select: { name: true } } },
  });
  const head = ["Created (UTC)", "Clipper", "Username", "Account id", "Amount", "Currency", "Status", "Pay to", "Transaction", "Campaign", "Note", "Paid (UTC)"];
  const lines = rows.map((p) =>
    [
      p.createdAt.toISOString().replace("T", " ").slice(0, 16),
      p.user.globalName || p.user.username,
      p.user.username,
      p.user.id,
      Number(p.amount).toFixed(2),
      p.currency,
      p.status,
      p.paymentMethod,
      p.transactionId,
      p.campaign?.name,
      p.note,
      p.processedAt?.toISOString().replace("T", " ").slice(0, 16),
    ]
      .map(cell)
      .join(","),
  );
  const day = new Date().toISOString().slice(0, 10);
  return new Response([head.join(","), ...lines].join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="viralytics-payouts-${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
