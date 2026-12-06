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

async function probe(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number | null; ms: number | null; body?: unknown }> {
  const t0 = performance.now();
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(6000), ...init });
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

/** Real, server-side checks of the services visitors depend on. Re-run every few minutes. */
export async function getStatusReport(): Promise<StatusReport> {
  "use cache";
  cacheLife("minutes");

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
        description: "viralytics.online and brands.viralytics.online — pages, docs and policies",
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
