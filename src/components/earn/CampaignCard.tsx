import Link from "next/link";
import type { CampaignCard as Card } from "@/lib/server/campaigns";
import { CampaignArt } from "@/components/campaign/Art";
import { compact, money } from "@/lib/format";
import { Meter } from "./Meter";
import { PlatformRow, StatusPill } from "./bits";

export function rateLine(c: Pick<Card, "cpm" | "payPerApproved" | "currency">) {
  if (c.cpm && c.cpm > 0) return { big: money(c.cpm, c.currency, { cents: true }), small: "per 1,000 views" };
  if (c.payPerApproved && c.payPerApproved > 0) return { big: money(c.payPerApproved, c.currency, { cents: true }), small: "per approved clip" };
  return { big: "See brief", small: "for the rate" };
}

/** `isNew` marks a campaign that went live since this person last opened the page. */
export function CampaignCard({ c, priority = false, href, isNew = false }: { c: Card; priority?: boolean; href?: string; isNew?: boolean }) {
  const rate = rateLine(c);
  const ended = c.status === "CLOSED" || c.status === "ARCHIVED";
  return (
    <Link
      href={href ?? `/earn/${c.id}`}
      prefetch={priority ? true : undefined}
      className={`group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-panel transition-[border-color,background,transform] duration-300 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:border-line-2 hover:bg-panel-2 ${
        ended ? "opacity-70 hover:opacity-100" : ""
      }`}
    >
      <div className="relative aspect-[4/3] [&_img]:transition-transform [&_img]:duration-700 [&_img]:ease-[var(--ease-out-expo)] group-hover:[&_img]:scale-[1.04]">
        <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} priority={priority}>
          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <StatusPill status={c.status} />
              {isNew && <span className="rounded-full bg-signal px-2 py-0.5 text-[0.75rem] font-semibold text-ink">New</span>}
            </span>
            <span className="rounded-full bg-ink/55 px-2.5 py-1.5 backdrop-blur-md">
              <PlatformRow platforms={c.platforms} className="text-bone" />
            </span>
          </div>
          <div className="absolute inset-x-4 bottom-4">
            <p className="truncate text-[0.875rem] text-bone/70">{c.brandName || "Viralytics"}</p>
            <h3 className="wide mt-0.5 line-clamp-2 text-[1.3rem] font-semibold leading-[1.12] text-bone">{c.name}</h3>
          </div>
        </CampaignArt>
      </div>

      <div className="flex flex-1 flex-col justify-end p-4 sm:p-5">
        <p className="flex items-baseline gap-2">
          <span className="display text-[1.75rem] leading-none text-bone">{rate.big}</span>
          <span className="text-[0.875rem] text-mute">{rate.small}</span>
        </p>
        <Meter value={c.stats.progress} className="mt-4" />
        <div className="label mt-2.5 flex items-center justify-between gap-3 text-mute">
          {c.budget ? (
            <span>
              <span className="tabular-nums text-bone">{money(c.stats.remaining ?? 0, c.currency)}</span> left of {money(c.budget, c.currency)}
            </span>
          ) : c.viewsGoal ? (
            <span>
              <span className="tabular-nums text-bone">{compact(c.stats.approvedViews)}</span> of {compact(c.viewsGoal)} views
            </span>
          ) : (
            <span>No budget cap</span>
          )}
          <span className="shrink-0">{c.timeLeft}</span>
        </div>
      </div>
    </Link>
  );
}
