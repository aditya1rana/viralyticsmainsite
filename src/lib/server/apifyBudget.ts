import "server-only";
import { COLORS, dmAdmins } from "./discord";

// Keeps Apify inside its monthly credit, so the site never spends past the free allowance.
// Apify reports this month's usage and the account's hard limit; view sync stops at 80% of it and
// account checks at 95%, so the last credit is kept for clippers verifying their accounts.
// APIFY_MONTHLY_BUDGET_USD, when set, lowers the limit below the plan's.

export type ApifyUsage = { used: number; limit: number; share: number; resetsAt: Date | null };
export type ApifyPurpose = "sync" | "check";

const STOP_AT: Record<ApifyPurpose, number> = { sync: 0.8, check: 0.95 };
const USAGE_TTL_MS = 5 * 60_000;
const ALERT_QUIET_MS = 12 * 3600_000;

let cached: { at: number; usage: ApifyUsage | null } | null = null;
const lastAlert = new Map<ApifyPurpose, number>();

const usd = (n: number) => `$${n.toFixed(2)}`;
const day = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "the next billing cycle");

/** This month's Apify usage against the limit, cached for 5 minutes. Null when Apify can't be asked. */
export async function apifyUsage(): Promise<ApifyUsage | null> {
  if (cached && Date.now() - cached.at < USAGE_TTL_MS) return cached.usage;
  const token = String(process.env.APIFY_TOKEN || "").trim();
  if (!token) return null;
  let usage: ApifyUsage | null = null;
  try {
    const res = await fetch("https://api.apify.com/v2/users/me/limits", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as {
      data?: { monthlyUsageCycle?: { endAt?: string }; limits?: { maxMonthlyUsageUsd?: number }; current?: { monthlyUsageUsd?: number } };
    } | null;
    if (!res.ok || !body?.data) throw new Error(`HTTP ${res.status}`);
    const plan = Number(body.data.limits?.maxMonthlyUsageUsd) || 0;
    const own = Number(process.env.APIFY_MONTHLY_BUDGET_USD) || 0;
    const limit = own > 0 && (plan <= 0 || own < plan) ? own : plan;
    const used = Number(body.data.current?.monthlyUsageUsd) || 0;
    const end = body.data.monthlyUsageCycle?.endAt ? new Date(body.data.monthlyUsageCycle.endAt) : null;
    usage = { used, limit, share: limit > 0 ? used / limit : 0, resetsAt: end && !Number.isNaN(end.getTime()) ? end : null };
  } catch (err) {
    console.warn("[apify] usage check failed", err);
  }
  cached = { at: Date.now(), usage };
  return usage;
}

/** The message staff see when a kind of Apify work is held back. */
export function apifyStopNote(purpose: ApifyPurpose, u: ApifyUsage) {
  const what = purpose === "sync" ? "View sync for Instagram, TikTok and X is" : "Instagram, TikTok and X account checks are";
  return `Apify credit is ${usd(u.used)} of ${usd(u.limit)} this month. ${what} paused until it resets on ${day(u.resetsAt)}. YouTube still works.`;
}

/**
 * Whether Apify work of this kind may run. When it may not, the admins get one Discord DM (per
 * server instance, every 12 hours at most). If Apify can't report usage, work goes ahead: Apify's
 * own hard limit still stops spending past the plan.
 */
export async function apifyAllows(purpose: ApifyPurpose): Promise<{ ok: true } | { ok: false; usage: ApifyUsage }> {
  const usage = await apifyUsage();
  if (!usage || usage.limit <= 0 || usage.share < STOP_AT[purpose]) return { ok: true };
  const last = lastAlert.get(purpose) ?? 0;
  if (Date.now() - last > ALERT_QUIET_MS) {
    lastAlert.set(purpose, Date.now());
    await dmAdmins({
      embeds: [
        {
          title: purpose === "sync" ? "View sync paused to save Apify credit" : "Account checks paused to save Apify credit",
          color: COLORS.bad,
          description: `${apifyStopNote(purpose, usage)}\n\nTo carry on before then, add credit in Apify or raise APIFY_MONTHLY_BUDGET_USD in Vercel.`,
        },
      ],
    }).catch((err) => console.warn("[apify] alert failed", err));
  }
  return { ok: false, usage };
}
