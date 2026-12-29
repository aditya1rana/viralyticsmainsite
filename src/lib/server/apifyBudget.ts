import "server-only";
import { COLORS, dmAdmins } from "./discord";

// Keeps Apify inside its monthly credit, so the site never spends past the free allowance.
// With a second key (APIFY_TOKEN_2) the site moves to it when the first account runs out.
// Apify reports this month's usage and the account's hard limit; view sync stops at 80% of it and
// account checks at 95%, so the last credit is kept for clippers verifying their accounts.
// APIFY_MONTHLY_BUDGET_USD, when set, lowers the limit below the plan's.

export type ApifyUsage = { used: number; limit: number; share: number; resetsAt: Date | null };
export type ApifyPurpose = "sync" | "check";

const STOP_AT: Record<ApifyPurpose, number> = { sync: 0.8, check: 0.95 };
const USAGE_TTL_MS = 5 * 60_000;
const ALERT_QUIET_MS = 12 * 3600_000;

const cache = new Map<string, { at: number; usage: ApifyUsage | null }>();
const lastAlert = new Map<ApifyPurpose, number>();

const usd = (n: number) => `$${n.toFixed(2)}`;
const day = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "the next billing cycle");

/** The Apify keys in the order they're used: APIFY_TOKEN first, then APIFY_TOKEN_2 once that one runs out. */
export const apifyTokens = () => [...new Set([process.env.APIFY_TOKEN, process.env.APIFY_TOKEN_2].map((t) => String(t || "").trim()).filter(Boolean))];

/** One account's usage this month against its limit, cached for 5 minutes. Null when Apify can't be asked. */
async function usageOf(token: string): Promise<ApifyUsage | null> {
  const cached = cache.get(token);
  if (cached && Date.now() - cached.at < USAGE_TTL_MS) return cached.usage;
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
  cache.set(token, { at: Date.now(), usage });
  return usage;
}

/** This month's usage across all the keys together. Null when Apify can't be asked about any of them. */
export async function apifyUsage(): Promise<ApifyUsage | null> {
  const all = (await Promise.all(apifyTokens().map(usageOf))).filter((u): u is ApifyUsage => u !== null);
  if (!all.length) return null;
  const used = all.reduce((n, u) => n + u.used, 0);
  const limit = all.reduce((n, u) => n + u.limit, 0);
  const resets = all.map((u) => u.resetsAt?.getTime()).filter((t): t is number => t != null);
  return { used, limit, share: limit > 0 ? used / limit : 0, resetsAt: resets.length ? new Date(Math.min(...resets)) : null };
}

/** The keys with credit left for this kind of work, in order. An account Apify can't report on counts as having some. */
async function keysWithCredit(purpose: ApifyPurpose) {
  const tokens = apifyTokens();
  const usages = await Promise.all(tokens.map(usageOf));
  return tokens.filter((_, i) => {
    const u = usages[i];
    return !u || u.limit <= 0 || u.share < STOP_AT[purpose];
  });
}

type ApifyResponse = { ok: boolean; status: number; body: unknown };

/** Whether Apify turned the request away because of the account (bad key, no credit, a limit), so another key may work. */
const refused = (res: ApifyResponse) =>
  [401, 402, 403].includes(res.status) || (res.status === 429 && /usage|credit|limit/i.test(String((res.body as { error?: { message?: unknown } } | null)?.error?.message ?? "")));

/**
 * Makes an Apify request with the first key that has credit, moving on to the next one when Apify
 * refuses it. A refused request never starts a run, so nothing is paid for twice.
 */
export async function withApifyKey<T extends ApifyResponse>(purpose: ApifyPurpose, request: (token: string) => Promise<T>): Promise<T> {
  const ready = await keysWithCredit(purpose);
  const tokens = ready.length ? ready : apifyTokens();
  if (!tokens.length) throw new Error("APIFY_TOKEN is not set");
  let res = await request(tokens[0]);
  for (let i = 1; i < tokens.length && refused(res); i++) {
    console.warn(`[apify] key ${apifyTokens().indexOf(tokens[i - 1]) + 1} refused (HTTP ${res.status}), trying the next one`);
    res = await request(tokens[i]);
  }
  return res;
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
  if (!apifyTokens().length || (await keysWithCredit(purpose)).length) return { ok: true };
  const usage = (await apifyUsage())!; // no key has credit, so every one of them reported its usage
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
