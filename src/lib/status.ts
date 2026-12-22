import { cacheLife } from "next/cache";
import { db } from "./server/db";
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

/**
 * Can a form message be saved right now? Reads the table it would go into, with the same time limit.
 * Connecting comes first and isn't timed: a server that just woke up would look slow otherwise.
 */
const canSaveMessages = (): Promise<{ ok: boolean; ms: number | null }> =>
  Promise.race([
    readMessages().catch(() => ({ ok: false, ms: null })),
    new Promise<{ ok: boolean; ms: null }>((done) => setTimeout(() => done({ ok: false, ms: null }), WAIT)),
  ]);

async function readMessages() {
  await db.$connect();
  const t0 = performance.now();
  await db.inquiry.findFirst({ select: { id: true } });
  return { ok: true, ms: Math.round(performance.now() - t0) };
}

/**
 * The forms work when a message is saved on our side or emailed by FormSubmit (see InquiryForm). FormSubmit
 * answers servers like ours with a 403 even when it is up, so its answer only counts when it is a yes.
 */
function formsCheck(saving: { ok: boolean; ms: number | null }, mail: Probe): Pick<ServiceCheck, "state" | "latencyMs" | "detail"> {
  if (saving.ok) return { state: stateFor(true, saving.ms), latencyMs: saving.ms, detail: "Messages are being saved" };
  if (mail.ok) return { state: stateFor(true, mail.ms), latencyMs: mail.ms, detail: "Messages are going by email" };
  return { state: "down", latencyMs: null, detail: "Messages can't be confirmed" };
}

/** Real, server-side checks of the services visitors depend on. Re-run about once an hour, or within minutes after a bad result. */
export async function getStatusReport(): Promise<StatusReport> {
  "use cache";

  const [cal, discord, mail, saving] = await Promise.all([
    probe(site.bookingUrl, { headers: { "user-agent": "ViralyticsStatus/1.0" } }),
    probe(`https://discord.com/api/v10/invites/${site.discordInviteCode}?with_counts=true`, { headers: { accept: "application/json" } }),
    probe("https://formsubmit.co/", { method: "HEAD" }),
    canSaveMessages(),
  ]);

  const discordBody = discord.body as { guild?: { name?: string }; approximate_member_count?: number } | undefined;
  const discordOk = discord.ok && !!discordBody?.guild;

  const services: ServiceCheck[] = [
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
      description: "Messages from the contact and support pages",
      provider: "Viralytics and FormSubmit",
      ...formsCheck(saving, mail),
    },
  ];

  // A short network hiccup must not stay on the page as an outage for an hour.
  if (services.every((x) => x.state === "operational")) cacheLife("hours");
  else cacheLife({ stale: 60, revalidate: 60, expire: 300 });

  return { checkedAt: new Date().toISOString(), services };
}
