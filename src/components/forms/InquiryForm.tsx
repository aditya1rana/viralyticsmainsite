"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { site } from "@/lib/site";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

const services = [
  "Reposting / distribution campaign",
  "Creative clipping campaign",
  "End-to-end campaign",
  "Short-form clipping only",
  "Not sure yet",
];

const supportTopics = ["Existing campaign", "Billing or invoices", "Clipper question", "Data or privacy request", "Something else"];

function buildMailto(data: Record<string, string>) {
  const subject = encodeURIComponent(`Viralytics ${data.form_type === "support" ? "support request" : "inquiry"}: ${data.name || "New"}`);
  const body = encodeURIComponent(
    Object.entries(data)
      .filter(([k]) => !k.startsWith("_") && k !== "form_type")
      .map(([k, v]) => `${k.replace(/_/g, " ").toUpperCase()}: ${v}`)
      .join("\n"),
  );
  return `mailto:${site.email}?subject=${subject}&body=${body}`;
}

/**
 * Business inquiry / support form. Submits to the Viralytics inbox via FormSubmit.
 * Success is only shown after the endpoint confirms delivery; otherwise the visitor
 * gets a pre-filled email instead of a fake confirmation.
 */
export function InquiryForm({ variant = "inquiry" }: { variant?: "inquiry" | "support" }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [mailto, setMailto] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const data = Object.fromEntries(Array.from(fd.entries()).map(([k, v]) => [k, String(v).trim()]));

    if (data._honey) {
      // Bot trap: humans never see this field.
      setStatus({ kind: "sent" });
      return;
    }

    setStatus({ kind: "sending" });
    setMailto(buildMailto(data));
    // Saved on our side for the admin's Inquiries page, and emailed. Either one getting through is enough.
    const saved = fetch("/api/inquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
      .then((r) => r.ok)
      .catch(() => false);
    const emailed = (async () => {
      const res = await fetch(`https://formsubmit.co/ajax/${site.email}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          ...data,
          _subject: `${variant === "support" ? "Support request" : "New inquiry"} — ${data.name}${data.company ? ` (${data.company})` : ""}`,
          _template: "table",
          _captcha: "false",
        }),
      });
      const json = (await res.json().catch(() => null)) as { success?: string | boolean; message?: string } | null;
      const ok = res.ok && (json?.success === true || json?.success === "true");
      if (!ok) throw new Error(json?.message || `Request failed (${res.status})`);
      return true;
    })();
    const emailError = emailed.then(
      () => null,
      (err: unknown) => (err instanceof DOMException ? "The form took too long to send." : err instanceof Error ? err.message : "The form couldn't be sent."),
    );
    // Saved is enough: the email goes on in the background, so a slow mail service never keeps anyone waiting.
    const problem = (await saved) ? null : await emailError;
    if (problem === null) {
      setStatus({ kind: "sent" });
      form.reset();
    } else {
      setStatus({ kind: "error", message: problem });
    }
  }

  // Open fields: a single rule under each one that turns orange on focus, no box around it.
  const field =
    "peer w-full rounded-none border-0 border-b border-line-2 bg-transparent px-0 pb-3 pt-7 text-[1.05rem] text-bone outline-none transition-colors placeholder:text-transparent hover:border-bone/40 focus:border-signal focus-visible:outline-none";
  const lbl =
    "label pointer-events-none absolute left-0 top-1.5 text-[0.62rem] text-dim transition-colors peer-focus:text-signal";

  if (status.kind === "sent") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex min-h-[420px] flex-col items-start justify-center border-t border-line-2 pt-10"
        role="status"
      >
        <CheckCircle2 className="h-10 w-10 text-signal" />
        <h3 className="display mt-6 text-3xl">Message received.</h3>
        <p className="mt-4 max-w-md text-pretty leading-relaxed text-mute">
          Thanks — your {variant === "support" ? "request" : "inquiry"} is in our inbox and we&apos;ll reply by email.
          Want to move faster? Pick a time for a strategy call.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={site.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-magnetic
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-signal px-5 font-medium text-ink transition-[background,translate,transform] duration-300 hover:bg-ember active:scale-[0.96]"
          >
            Book a call <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" />
          </a>
          <button
            type="button"
            onClick={() => setStatus({ kind: "idle" })}
            className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-bone transition-[border-color,transform] hover:border-bone/40 active:scale-[0.96]"
          >
            Send another
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate={false}>
      <input type="hidden" name="form_type" value={variant} />
      <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <div className="relative">
          <input id="f-name" name="name" required autoComplete="name" placeholder="Name" className={field} maxLength={120} />
          <label htmlFor="f-name" className={lbl}>
            Name *
          </label>
        </div>
        <div className="relative">
          <input id="f-email" name="email" type="email" required autoComplete="email" placeholder="Email" className={field} maxLength={200} />
          <label htmlFor="f-email" className={lbl}>
            Email *
          </label>
        </div>
        {variant === "inquiry" ? (
          <>
            <div className="relative">
              <input id="f-company" name="company" autoComplete="organization" placeholder="Company" className={field} maxLength={160} />
              <label htmlFor="f-company" className={lbl}>
                Company
              </label>
            </div>
            <div className="relative">
              <input id="f-site" name="website_or_social" placeholder="Website / social" className={field} maxLength={300} />
              <label htmlFor="f-site" className={lbl}>
                Website / social profile
              </label>
            </div>
          </>
        ) : (
          <div className="relative sm:col-span-2">
            <input id="f-ref" name="campaign_or_account" placeholder="Campaign" className={field} maxLength={200} />
            <label htmlFor="f-ref" className={lbl}>
              Campaign name or Discord username (optional)
            </label>
          </div>
        )}
        <div className="relative sm:col-span-2">
          <select
            id="f-service"
            name={variant === "inquiry" ? "service" : "topic"}
            required
            defaultValue=""
            className={`${field} appearance-none`}
          >
            <option value="" disabled>
              Select…
            </option>
            {(variant === "inquiry" ? services : supportTopics).map((s) => (
              <option key={s} value={s} className="bg-panel">
                {s}
              </option>
            ))}
          </select>
          <label htmlFor="f-service" className={lbl}>
            {variant === "inquiry" ? "What service are you interested in? *" : "Topic *"}
          </label>
          <span aria-hidden className="pointer-events-none absolute right-0 top-1/2 text-dim">
            ▾
          </span>
        </div>
        <div className="relative sm:col-span-2">
          <textarea
            id="f-message"
            name="message"
            required
            rows={5}
            placeholder="Message"
            className={`${field} resize-y`}
            maxLength={5000}
          />
          <label htmlFor="f-message" className={lbl}>
            {variant === "inquiry" ? "Tell us about your content and goals *" : "How can we help? *"}
          </label>
        </div>
      </div>

      <AnimatePresence>
        {status.kind === "error" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
            role="alert"
          >
            <div className="mt-5 border-l-2 border-signal pl-4 text-sm text-bone">
              <p>
                We couldn&apos;t send that through the form ({status.message}). Nothing was lost — send it straight to
                our inbox instead:
              </p>
              {mailto && (
                <a href={mailto} className="mt-3 inline-flex items-center gap-2 font-medium text-ember underline underline-offset-4">
                  <Mail className="h-4 w-4" /> Open a pre-filled email to {site.email}
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-dim sm:max-w-xs">
          By sending this form you agree to our{" "}
          <a href="/privacy" className="text-mute underline underline-offset-2 transition-colors hover:text-bone">
            privacy policy
          </a>
          . We only use your details to reply.
        </p>
        <button
          type="submit"
          disabled={status.kind === "sending"}
          data-magnetic
          className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-signal pl-6 pr-5 font-medium text-ink transition-[background,translate,transform] duration-300 hover:bg-ember active:scale-[0.96] disabled:cursor-wait disabled:opacity-70"
        >
          {status.kind === "sending" ? (
            <>
              Sending <Loader2 className="h-4 w-4 animate-spin" />
            </>
          ) : (
            <>
              {variant === "inquiry" ? "Send inquiry" : "Send request"}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
