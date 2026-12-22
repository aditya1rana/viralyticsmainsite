import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { missingTable } from "./logins";
import { inquiryReceived } from "./notify";
import { visitJourneys, visitorIdFor } from "./visits";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const WINDOW = 15 * 60_000;
/** Messages accepted in one window from one sender, and from everyone together. */
const PER_SENDER = 4;
const OVERALL = 60;

/** True when this sender, or the form as a whole, has sent enough lately. Lets messages through if it can't tell. */
export async function tooManyInquiries(headers: Headers) {
  const createdAt = { gte: new Date(Date.now() - WINDOW) };
  try {
    const [mine, all] = await Promise.all([
      db.inquiry.count({ where: { visitorId: visitorIdFor(headers), createdAt } }),
      db.inquiry.count({ where: { createdAt } }),
    ]);
    return mine >= PER_SENDER || all >= OVERALL;
  } catch {
    return false;
  }
}

/**
 * Saves a contact-form message and lets the admins know on Discord, with the sender's browser and visitor
 * codes so the admin can see the visits that led to it. Returns false when it couldn't be saved
 * (the form still emails it).
 */
export async function saveInquiry(body: Record<string, unknown>, headers: Headers, browserId: string | null) {
  const host = (headers.get("host") ?? "").split(":")[0];
  const name = text(body.name, 200);
  const email = text(body.email, 320);
  const message = text(body.message, 5000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) return false;
  const fields = Object.fromEntries(
    Object.entries(body)
      .filter(([k, v]) => !k.startsWith("_") && typeof v === "string")
      .slice(0, 20)
      .map(([k, v]) => [k.slice(0, 60), text(v, 5000)]),
  );
  try {
    const row = await db.inquiry.create({
      data: {
        kind: body.form_type === "support" ? "support" : "inquiry",
        name,
        email,
        company: text(body.company, 200) || null,
        message,
        fields,
        host: host.slice(0, 100),
        visitorId: visitorIdFor(headers),
        browserId,
      },
    });
    inquiryReceived(row.id);
    return true;
  } catch (e) {
    if (!missingTable(e)) console.error("Could not save the inquiry", e);
    return false;
  }
}

export const INQUIRY_FILTERS = { open: "Waiting", handled: "Handled", all: "Everything" } as const;
type InquiryFilter = keyof typeof INQUIRY_FILTERS;

/** Messages newest first, each with the visit that sent it when it can be found. Null before the table exists. */
export async function listInquiries(opts: { filter?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const filter: InquiryFilter = opts.filter && opts.filter in INQUIRY_FILTERS ? (opts.filter as InquiryFilter) : "open";
  const where: Prisma.InquiryWhereInput = { open: { handledAt: null }, handled: { handledAt: { not: null } }, all: {} }[filter];
  try {
    const [rows, total, open] = await Promise.all([
      db.inquiry.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 30, take: 30 }),
      db.inquiry.count({ where }),
      db.inquiry.count({ where: { handledAt: null } }),
    ]);
    const journeys = await visitJourneys(rows.map((r) => ({ id: r.id, visitorId: r.visitorId, browserId: r.browserId, at: r.createdAt })));
    return { rows, journeys, total, open, filter, page, pages: Math.max(1, Math.ceil(total / 30)) };
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}

/** Marks a message handled by an admin, or back to waiting with null. */
export async function setInquiryHandled(id: string, adminId: string | null) {
  await db.inquiry.updateMany({ where: { id }, data: adminId ? { handledAt: new Date(), handledBy: adminId } : { handledAt: null, handledBy: null } });
}
