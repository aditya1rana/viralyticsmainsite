import "server-only";
import type { DiscordMessage } from "./discord";

/**
 * Email for members who signed in with Google (they have no Discord to DM), sent through Resend's API.
 * Needs RESEND_API_KEY and EMAIL_FROM (an address on a domain verified in Resend, e.g.
 * "Viralytics <updates@viralytics.online>"). Unset means email is off: nothing is sent and nothing fails.
 */
const env = (k: string) => String(process.env[k] ?? "").trim();

export const emailEnabled = () => Boolean(env("RESEND_API_KEY") && env("EMAIL_FROM"));

let warned = false;

export async function sendEmail(to: string, subject: string, html: string, text: string) {
  if (!emailEnabled()) {
    if (!warned) console.warn("[email] RESEND_API_KEY / EMAIL_FROM not set: member emails are off");
    warned = true;
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env("EMAIL_FROM"), to: [to], subject, html, text }),
      cache: "no-store",
    });
    if (!res.ok) console.warn(`[email] send -> ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
    return res.ok;
  } catch (err) {
    console.warn("[email] send", err);
    return false;
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Discord's light markdown (**bold**, bare links, new lines) as email HTML. */
function toHtml(md: string) {
  return esc(md)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#ff5a1f">$1</a>')
    .replace(/\n/g, "<br>");
}

/** Strips markdown for the plain-text part. */
const toText = (md: string) => md.replace(/\*\*(.+?)\*\*/g, "$1");

/**
 * The same message a Discord member gets as a DM, as an email: the embed's title is the subject and the
 * heading, its text and fields the body, and its link a button.
 */
export function emailFromMessage(message: DiscordMessage) {
  const e = message.embeds?.[0];
  const subject = e?.title || "An update from Viralytics";
  const parts = [e?.description, ...(e?.fields ?? []).map((f) => `**${f.name}:** ${f.value}`), e?.footer?.text].filter(Boolean) as string[];
  const body = parts.join("\n\n");
  const button = e?.url
    ? `<p style="margin:28px 0 0"><a href="${esc(e.url)}" style="display:inline-block;background:#ff5a1f;color:#080808;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:999px">Open on Viralytics</a></p>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#f3efe8;padding:32px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#141414">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
<p style="margin:0 0 20px;font-weight:800;letter-spacing:.04em;color:#ff5a1f">VIRALYTICS</p>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.25">${esc(subject)}</h1>
<div style="font-size:15px;line-height:1.6;color:#3a3a3a">${toHtml(body)}</div>${button}
</div>
<p style="max-width:560px;margin:16px auto 0;font-size:12px;color:#8a847c;text-align:center">You get this because you clip with Viralytics and signed in with Google.</p>
</body></html>`;
  const text = [subject, "", toText(body), e?.url ? `\nOpen: ${e.url}` : ""].join("\n");
  return { subject, html, text };
}
