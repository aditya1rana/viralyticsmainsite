import { requireAdmin } from "@/lib/server/auth";
import { adminSubmissions } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { PageTitle, Pager } from "@/components/app/Shell";
import { ClipsTable, type ClipRow } from "@/components/admin/ClipsTable";
import { Tabs, qs } from "@/components/admin/Filters";
import { PLATFORMS, platformInfo, type PlatformKey } from "@/lib/platforms";
import { ago, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Clips" };

const STATUSES = [["ALL", "All"], ["PENDING", "Pending"], ["FLAGGED", "Flagged"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"]] as const;

export default async function AdminClips({ searchParams }: PageProps<"/admin/clips">) {
  await requireAdmin();
  const sp = (await searchParams) as Record<string, string | undefined>;
  const status = STATUSES.some(([k]) => k === sp.status) ? sp.status! : "ALL";
  const [data, campaigns] = await Promise.all([
    adminSubmissions({ status, campaign: sp.campaign, platform: sp.platform, q: sp.q, user: sp.user, page: Number(sp.page) || 1 }),
    db.campaign.findMany({ where: { guildId: guildId() }, select: { id: true, name: true }, orderBy: { createdAt: "desc" } }),
  ]);
  const rows: ClipRow[] = data.rows.map((s) => ({
    id: s.id,
    shortId: s.shortId,
    platform: s.platform as PlatformKey,
    url: s.originalUrl,
    status: s.status,
    views: s.viewsCount,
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

  return (
    <>
      <PageTitle title="Clips" sub={`Every clip submitted on the site or through the bot. ${whole(data.total)} match the current filters.`} />
      <div className="mb-4 flex flex-col gap-3">
        <Tabs base="/admin/clips" param="status" value={status} options={STATUSES} query={sp} />
        <form className="flex flex-wrap gap-2" action="/admin/clips">
          {status !== "ALL" && <input type="hidden" name="status" value={status} />}
          {sp.user && <input type="hidden" name="user" value={sp.user} />}
          <select name="campaign" defaultValue={sp.campaign ?? ""} className="field !h-10 !w-auto min-w-[12rem]">
            <option value="">All campaigns</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="platform" defaultValue={sp.platform ?? ""} className="field !h-10 !w-auto">
            <option value="">All platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {platformInfo[p].short}
              </option>
            ))}
          </select>
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search id, link, handle or clipper" className="field !h-10 !w-64" />
          <button type="submit" className="h-10 rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40">
            Filter
          </button>
        </form>
      </div>
      <ClipsTable rows={rows} />
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/clips", { ...sp, page: p })} />
    </>
  );
}
