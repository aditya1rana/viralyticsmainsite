import Link from "next/link";
import type { CampaignCard as Card } from "@/lib/server/campaigns";
import { compact, money } from "@/lib/format";
import { Meter } from "./Meter";
import { BrandTile, PlatformRow, StatusPill } from "./bits";

export function rateLine(c: Pick<Card, "cpm" | "payPerApproved" | "currency">) {
  if (c.cpm && c.cpm > 0) return { big: money(c.cpm, c.currency, { cents: true }), small: "per 1,000 views" };
  if (c.payPerApproved && c.payPerApproved > 0) return { big: money(c.payPerApproved, c.currency, { cents: true }), small: "per approved clip" };
  return { big: "Set in brief", small: "rate" };
}

export function CampaignCard({ c, priority = false }: { c: Card; priority?: boolean }) {
  const rate = rateLine(c);
  const ended = c.status === "CLOSED" || c.status === "ARCHIVED";
  return (
    <Link
      href={`/earn/${c.id}`}
      prefetch={priority ? true : undefined}
      className={`group relative flex flex-col rounded-[20px] border border-line bg-panel p-5 transition-[border-color,background,transform] duration-300 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:border-line-2 hover:bg-panel-2 sm:p-6 ${
        ended ? "opacity-70 hover:opacity-100" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <BrandTile name={c.brandName || c.name} size={38} />
        <span className="min-w-0 flex-1 truncate text-[0.9375rem] text-mute">{c.brandName || "Viralytics"}</span>
        <StatusPill status={c.status} />
      </div>

      <h3 className="wide mt-5 line-clamp-2 min-h-[2.6em] text-[1.35rem] font-semibold leading-[1.15] text-bone">{c.name}</h3>

      <div className="mt-5 flex items-end justify-between gap-4">
        <p>
          <span className="display block text-[2rem] leading-none text-bone">{rate.big}</span>
          <span className="label mt-1.5 block text-mute">{rate.small}</span>
        </p>
        <PlatformRow platforms={c.platforms} className="pb-1" />
      </div>

      <div className="mt-6">
        <Meter value={c.stats.progress} />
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
            <span>
              <span className="tabular-nums text-bone">{compact(c.stats.approvedViews)}</span> approved views
            </span>
          )}
          <span className="shrink-0">{c.timeLeft}</span>
        </div>
      </div>
    </Link>
  );
}
