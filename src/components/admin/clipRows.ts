import type { adminSubmissions } from "@/lib/server/admin";
import type { ClipRow } from "./ClipGrid";
import type { PlatformKey } from "@/lib/platforms";
import { ago } from "@/lib/format";

type Submission = Awaited<ReturnType<typeof adminSubmissions>>["rows"][number];

/** Server rows to the clips table's shape. One mapping for every page that shows the table. */
export function toClipRows(rows: Submission[]): ClipRow[] {
  return rows.map((s) => ({
    id: s.id,
    shortId: s.shortId,
    platform: s.platform as PlatformKey,
    url: s.originalUrl,
    thumbnailUrl: s.thumbnailUrl,
    status: s.status,
    views: s.viewsCount,
    uncounted: s.uncountedViews,
    likes: s.likesCount,
    notes: s.notes,
    reviewNote: s.reviewNote,
    creatorHandle: s.creatorHandle,
    createdAt: s.createdAt.toISOString(),
    when: ago(s.createdAt),
    user: { id: s.user.id, name: s.user.globalName || s.user.username, avatarUrl: s.user.avatarUrl },
    campaign: {
      id: s.campaign.id,
      name: s.campaign.name,
      currency: s.campaign.currency,
      earn: (s.viewsCount / 1000) * Number(s.campaign.cpmRate ?? 0) + Number(s.campaign.payPerApproved ?? 0),
    },
  }));
}
