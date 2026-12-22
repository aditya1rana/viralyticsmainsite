import { cacheLife } from "next/cache";
import { site } from "./site";

export type ServiceCheck = {
  id: string;
  name: string;
  description: string;
  provider: string;
  providerStatusUrl?: string;
  state: "operational" | "degraded" | "down";
  latencyMs: number | null;
  detail: string;
};

export type StatusReport = { checkedAt: string; services: ServiceCheck[] };

type Probe = { ok: boolean; status: number | null; ms: number | null; body?: unknown };

const WAIT = 6000;

/** One check, given up on after six seconds even when the request itself ignores its timeout. */
const probe = (url: string, init?: RequestInit): Promise<Probe> =>
  Promise.race([ask(url, init), new Promise<Probe>((done) => setTimeout(() => done({ ok: false, status: null, ms: null }), WAIT + 500))]);

async function ask(url: string, init?: RequestInit): Promise<Probe> {
  const t0 = performance.now();
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(WAIT), ...init });
    const ms = Math.round(performance.now() - t0);
    let body: unknown;
    if ((res.headers.get("content-type") ?? "").includes("application/json")) body = await res.json().catch(() => undefined);
    return { ok: res.ok, status: res.status, ms, body };
  } catch {
    return { ok: false, status: null, ms: null };
  }
}

const stateFor = (ok: boolean, ms: number | null): ServiceCheck["state"] =>
  !ok ? "down" : ms !== null && ms > 3000 ? "degraded" : "operational";

/** Real, server-side checks of the services visitors depend on. Re-run about once an hour. */
export async function getStatusReport(): Promise<StatusReport> {
  "use cache";
  cacheLife("hours");

  const [cal, discord, form] = await Promise.all([
    probe(site.bookingUrl, { headers: { "user-agent": "ViralyticsStatus/1.0" } }),
    probe(`https://discord.com/api/v10/invites/${site.discordInviteCode}?with_counts=true`, { headers: { accept: "application/json" } }),
    probe("https://formsubmit.co/", { method: "HEAD" }),
  ]);

  const discordBody = discord.body as { guild?: { name?: string }; approximate_member_count?: number } | undefined;
  const discordOk = discord.ok && !!discordBody?.guild;

  return {
    checkedAt: new Date().toISOString(),
    services: [
      {
        id: "website",
        name: "Website",
        description: "viralytics.online: pages, docs and policies",
        provider: "Viralytics",
        state: "operational",
        latencyMs: null,
        detail: "Serving this page",
      },
      {
        id: "booking",
        name: "Strategy call booking",
        description: "Scheduling page for strategy calls",
        provider: "Cal.com",
        providerStatusUrl: "https://status.cal.com",
        state: stateFor(cal.ok, cal.ms),
        latencyMs: cal.ms,
        detail: cal.status ? `HTTP ${cal.status}` : "No response",
      },
      {
        id: "discord",
        name: "Clipper community",
        description: "Discord server and invite link",
        provider: "Discord",
        providerStatusUrl: "https://discordstatus.com",
        state: stateFor(discordOk, discord.ms),
        latencyMs: discord.ms,
        detail: discordOk
          ? `Invite valid${typeof discordBody?.approximate_member_count === "number" ? ` · ${discordBody.approximate_member_count.toLocaleString("en-US")} members` : ""}`
          : discord.status
            ? `HTTP ${discord.status}`
            : "No response",
      },
      {
        id: "forms",
        name: "Inquiry & support forms",
        description: "Form delivery to the Viralytics inbox",
        provider: "FormSubmit",
        state: stateFor(form.ok, form.ms),
        latencyMs: form.ms,
        detail: form.status ? `HTTP ${form.status}` : "No response",
      },
    ],
  };
}
