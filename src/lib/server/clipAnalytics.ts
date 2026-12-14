import "server-only";
import { randomUUID } from "node:crypto";
import type { AnalyticsReportStatus, Prisma } from "@prisma/client";
import { db } from "./db";
import { guildId } from "./env";
import { UserError } from "./result";
import { deleteObjects, headObject, uploadUrl, viewUrl } from "./r2";
import {
  fileKind,
  IMAGE_TYPES,
  MAX_RECORDING_BYTES,
  MAX_RECORDINGS,
  MAX_SCREENSHOT_BYTES,
  MAX_SCREENSHOTS,
  megabytes,
  paysOut,
  VIDEO_TYPES,
  type AnalyticsFile,
} from "@/lib/clipAnalytics";
import { clipperCampaign } from "./campaigns";

/**
 * Clip analytics: for campaigns that ask for it, clippers upload screenshots (and optionally a screen
 * recording) of each approved clip's analytics. Files go straight from the browser to R2; this
 * module signs the uploads, checks what arrived and keeps one report row per clip.
 */

const keyPrefix = (campaignId: string, submissionId: string) => `viralytics/analytics/${campaignId}/${submissionId}/`;

/** The files list stored on a report, dropping anything that isn't a well-formed entry. */
export function reportFiles(value: Prisma.JsonValue): AnalyticsFile[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) return [];
    const { key, kind, type, size, name } = v as Record<string, unknown>;
    if (typeof key !== "string" || (kind !== "image" && kind !== "video") || typeof type !== "string") return [];
    return [{ key, kind, type, size: typeof size === "number" ? size : 0, name: typeof name === "string" ? name : "" }];
  });
}

/** The clip, if this clipper can add analytics for it now. */
async function uploadableClip(userId: string, submissionId: string) {
  const s = await db.submission.findFirst({
    where: { id: submissionId, userId, guildId: guildId(), status: { not: "DELETED" } },
    select: {
      id: true,
      campaignId: true,
      status: true,
      viewsCount: true,
      campaign: { select: { analyticsRequired: true, minViewsPerVideo: true } },
      analytics: { select: { status: true, files: true } },
    },
  });
  if (!s) throw new UserError("That clip isn't yours or no longer exists.");
  if (!s.campaign.analyticsRequired) throw new UserError("This campaign isn't asking for analytics.");
  if (s.status !== "APPROVED") throw new UserError("Analytics are only needed for approved clips.");
  if (!paysOut(s.viewsCount, s.campaign.minViewsPerVideo)) throw new UserError("This clip is under the campaign's minimum views, so it doesn't need analytics.");
  if (s.analytics?.status === "APPROVED") throw new UserError("The analytics for this clip are already approved.");
  return { ...s, files: reportFiles(s.analytics?.files ?? null) };
}

function checkCounts(files: { kind: "image" | "video" }[]) {
  const images = files.filter((f) => f.kind === "image").length;
  const videos = files.length - images;
  if (!files.length) throw new UserError("Add at least one screenshot or a screen recording.");
  if (images > MAX_SCREENSHOTS) throw new UserError(`Add up to ${MAX_SCREENSHOTS} screenshots.`);
  if (videos > MAX_RECORDINGS) throw new UserError("Add one screen recording at most.");
}

function checkFile(type: string, size: number, name: string) {
  const kind = fileKind(type);
  if (!kind) throw new UserError(`${name || "A file"} isn't a PNG, JPG or WebP screenshot, or an MP4, MOV or WebM recording.`);
  const max = kind === "image" ? MAX_SCREENSHOT_BYTES : MAX_RECORDING_BYTES;
  if (size > max) throw new UserError(`${name || "A file"} is over ${megabytes(max)}. ${kind === "image" ? "Screenshots" : "Recordings"} can be ${megabytes(max)} at most.`);
  if (size <= 0) throw new UserError(`${name || "A file"} is empty.`);
  return kind;
}

export type PlannedFile = { name: string; type: string; size: number };

/**
 * Signed upload links for new files, after checking the clip and that kept plus new files fit the
 * limits. Nothing is saved until `saveAnalyticsReport` confirms the uploads arrived.
 */
export async function planAnalyticsUpload(userId: string, submissionId: string, keep: string[], add: PlannedFile[]) {
  const s = await uploadableClip(userId, submissionId);
  const kept = s.files.filter((f) => keep.includes(f.key));
  const added = add.map((f) => ({ ...f, name: f.name.slice(0, 120), kind: checkFile(f.type, f.size, f.name) }));
  checkCounts([...kept, ...added]);
  const prefix = keyPrefix(s.campaignId, s.id);
  return Promise.all(
    added.map(async (f) => {
      const key = `${prefix}${randomUUID()}.${(f.kind === "image" ? IMAGE_TYPES : VIDEO_TYPES)[f.type]}`;
      return { key, type: f.type, url: await uploadUrl(key, f.type) };
    }),
  );
}

/**
 * Saves the clip's analytics as the kept files plus the newly uploaded ones, checking each upload in
 * R2 (it exists, its real size and type fit). The report goes back to the team for review; files
 * the clipper removed are deleted.
 */
export async function saveAnalyticsReport(userId: string, submissionId: string, keep: string[], added: { key: string; name: string }[], note: string) {
  const s = await uploadableClip(userId, submissionId);
  const prefix = keyPrefix(s.campaignId, s.id);
  const kept = s.files.filter((f) => keep.includes(f.key));
  const fresh: AnalyticsFile[] = [];
  for (const a of added) {
    if (!a.key.startsWith(prefix) || a.key.slice(prefix.length).includes("/") || s.files.some((f) => f.key === a.key)) {
      throw new UserError("One of the uploads doesn't belong to this clip. Try again.");
    }
    const head = await headObject(a.key);
    if (!head) throw new UserError(`${a.name || "A file"} didn't finish uploading. Try again.`);
    try {
      fresh.push({ key: a.key, kind: checkFile(head.type, head.size, a.name), type: head.type, size: head.size, name: a.name.slice(0, 120) });
    } catch (err) {
      await deleteObjects([a.key]);
      throw err;
    }
  }
  const files = [...kept, ...fresh];
  checkCounts(files);
  const data = {
    files: files as unknown as Prisma.InputJsonValue,
    note: note.trim().slice(0, 500) || null,
    status: "PENDING" as const,
    reviewedBy: null,
    reviewedAt: null,
    reviewNote: null,
  };
  await db.analyticsReport.upsert({
    where: { submissionId: s.id },
    create: { ...data, guildId: guildId(), submissionId: s.id, userId, campaignId: s.campaignId },
    update: data,
  });
  await deleteObjects(s.files.filter((f) => !keep.includes(f.key)).map((f) => f.key));
  return files.length;
}

export type ViewableFile = AnalyticsFile & { url: string };
const withUrls = (files: AnalyticsFile[]) => Promise.all(files.map(async (f) => ({ ...f, url: await viewUrl(f.key) })));

export type MyClipAnalytics = { status: AnalyticsReportStatus; reviewNote: string | null; note: string | null; files: ViewableFile[] };

/** The viewer's analytics in one campaign, by clip id, with links to view their files. */
export async function myClipAnalytics(userId: string, campaignId: string): Promise<Map<string, MyClipAnalytics>> {
  const rows = await db.analyticsReport.findMany({
    where: { userId, campaignId, guildId: guildId() },
    select: { submissionId: true, status: true, reviewNote: true, note: true, files: true },
  });
  const entries = await Promise.all(
    rows.map(async (r) => [r.submissionId, { status: r.status, reviewNote: r.reviewNote, note: r.note, files: await withUrls(reportFiles(r.files)) }] as const),
  );
  return new Map(entries);
}

/**
 * The clipper's clips that need analytics: approved, paying out (see paysOut), in campaigns that ask
 * for analytics, newest first, with their report if they've uploaded one.
 */
export async function requiredClips(userId: string, campaignIds?: string[]) {
  const rows = await db.submission.findMany({
    where: {
      userId,
      guildId: guildId(),
      status: "APPROVED",
      campaign: { analyticsRequired: true, ...clipperCampaign },
      ...(campaignIds ? { campaignId: { in: campaignIds } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      shortId: true,
      platform: true,
      originalUrl: true,
      viewsCount: true,
      campaignId: true,
      campaign: { select: { name: true, minViewsPerVideo: true } },
      analytics: { select: { status: true, reviewNote: true, note: true, files: true } },
    },
  });
  return rows.filter((s) => paysOut(s.viewsCount, s.campaign.minViewsPerVideo));
}
export type RequiredClip = Awaited<ReturnType<typeof requiredClips>>[number];

/** Whether a clip still needs the clipper to upload: nothing sent yet, or sent back. */
export const needsUpload = (c: Pick<RequiredClip, "analytics">) => !c.analytics || c.analytics.status === "REJECTED";

/** A required clip's report with links to view its files, for the uploader. */
export async function withReport(c: RequiredClip): Promise<MyClipAnalytics | null> {
  if (!c.analytics) return null;
  return { status: c.analytics.status, reviewNote: c.analytics.reviewNote, note: c.analytics.note, files: await withUrls(reportFiles(c.analytics.files)) };
}

// ── Staff ──────────────────────────────────────────────────────────────────────────────────────────

export type AnalyticsFilter = { status?: string; campaign?: string; page?: number };
const PAGE = 20;

/** Analytics reports for the review page, newest first, with view links for their files. */
export async function analyticsReports(f: AnalyticsFilter) {
  const status = f.status === "APPROVED" || f.status === "REJECTED" || f.status === "ALL" ? f.status : "PENDING";
  const where: Prisma.AnalyticsReportWhereInput = {
    guildId: guildId(),
    ...(status !== "ALL" ? { status } : {}),
    ...(f.campaign ? { campaignId: f.campaign } : {}),
  };
  const page = Math.max(1, f.page ?? 1);
  const [rows, total] = await Promise.all([
    db.analyticsReport.findMany({
      where,
      orderBy: { updatedAt: status === "PENDING" ? "asc" : "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: {
        submission: {
          select: {
            shortId: true,
            platform: true,
            originalUrl: true,
            viewsCount: true,
            uncountedViews: true,
            likesCount: true,
            creatorHandle: true,
            user: { select: { id: true, username: true, globalName: true } },
            campaign: { select: { id: true, name: true } },
          },
        },
      },
    }),
    db.analyticsReport.count({ where }),
  ]);
  const withFiles = await Promise.all(rows.map(async (r) => ({ ...r, viewFiles: await withUrls(reportFiles(r.files)) })));
  return { rows: withFiles, total, page, pages: Math.max(1, Math.ceil(total / PAGE)), status };
}

/** Campaigns that ask for analytics, with how far along their clippers are. */
export async function analyticsCampaigns() {
  const gid = guildId();
  const campaigns = await db.campaign.findMany({ where: { guildId: gid, analyticsRequired: true }, select: { id: true, name: true, status: true }, orderBy: { updatedAt: "desc" } });
  if (!campaigns.length) return [];
  const clips = await db.submission.findMany({
    where: { guildId: gid, campaignId: { in: campaigns.map((c) => c.id) }, status: "APPROVED" },
    select: { campaignId: true, viewsCount: true, campaign: { select: { minViewsPerVideo: true } }, analytics: { select: { status: true } } },
  });
  // Only clips that pay out need analytics, the same rule clippers see.
  const needed = clips.filter((s) => paysOut(s.viewsCount, s.campaign.minViewsPerVideo));
  return campaigns.map((c) => {
    const mine = needed.filter((s) => s.campaignId === c.id);
    const n = (st: AnalyticsReportStatus) => mine.filter((s) => s.analytics?.status === st).length;
    return { ...c, approvedClips: mine.length, pending: n("PENDING"), approved: n("APPROVED"), rejected: n("REJECTED"), missing: mine.filter((s) => !s.analytics).length };
  });
}

/** Approves or rejects a report. A rejection needs a reason; the clipper can then upload again. */
export async function reviewAnalytics(id: string, decision: "APPROVED" | "REJECTED", note: string, adminId: string) {
  const r = await db.analyticsReport.findFirst({ where: { id, guildId: guildId() }, select: { id: true } });
  if (!r) throw new UserError("That report no longer exists.");
  const reason = note.trim().slice(0, 500);
  if (decision === "REJECTED" && !reason) throw new UserError("Say what's missing, so the clipper knows what to upload.");
  await db.analyticsReport.update({
    where: { id },
    data: { status: decision, reviewedBy: adminId, reviewedAt: new Date(), reviewNote: reason || null },
  });
}
