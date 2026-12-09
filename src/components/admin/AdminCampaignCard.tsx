import Link from "next/link";
import type { AdminCampaignRow } from "@/lib/server/admin";
import { CampaignArt } from "@/components/campaign/Art";
import { Meter } from "@/components/earn/Meter";
import { PlatformRow, StatusPill } from "@/components/earn/bits";
import { rateLine } from "@/components/earn/CampaignCard";
import { compact, money, whole } from "@/lib/format";

/**
 * A campaign as a card for staff, in the same shape as the clipper board's cards: picture, name, rate
 * and budget, plus the numbers staff work from. `href` is where the picture and name lead;
 * `footer` holds the card's buttons, kept outside the link so each stays its own control.
 */
export function AdminCampaignCard({ c, href, footer }: { c: AdminCampaignRow; href: string; footer?: React.ReactNode }) {
  const rate = rateLine(c);
  const ended = c.status === "CLOSED" || c.status === "ARCHIVED";
  return (
    <li
      className={`group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-panel transition-[border-color,background] duration-300 hover:border-line-2 hover:bg-panel-2 ${
        ended ? "opacity-75 hover:opacity-100" : ""
      }`}
    >
      <Link href={href} className="flex flex-1 flex-col">
        <div className="relative aspect-[16/10] [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]">
          <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 1280px) 30vw, (min-width: 640px) 50vw, 100vw">
            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5">
                <StatusPill status={c.status} />
                {c.toReview > 0 && <span className="rounded-full bg-signal px-2 py-0.5 text-[0.75rem] font-semibold text-ink">{whole(c.toReview)} to review</span>}
              </span>
              <span className="rounded-full bg-ink/55 px-2.5 py-1.5 backdrop-blur-md">
                <PlatformRow platforms={c.platforms} className="text-bone" />
              </span>
            </div>
            <div className="absolute inset-x-4 bottom-4">
              <p className="truncate text-[0.875rem] text-bone/70">{c.brandName || "No brand"}</p>
              <h3 className="wide mt-0.5 line-clamp-2 text-[1.25rem] font-semibold leading-[1.12] text-bone">{c.name}</h3>
            </div>
          </CampaignArt>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <p className="flex items-baseline gap-2">
            <span className="display text-[1.5rem] leading-none text-bone">{rate.big}</span>
            <span className="text-[0.875rem] text-mute">{rate.small}</span>
          </p>
          <Meter value={c.stats.progress} className="mt-3.5" />
          <p className="label mt-2 text-mute">
            {c.budget ? (
              <>
                <span className="tabular-nums text-bone">{money(c.stats.spent, c.currency)}</span> of {money(c.budget, c.currency)} used
              </>
            ) : (
              <>
                <span className="tabular-nums text-bone">{money(c.stats.spent, c.currency)}</span> earned, no budget cap
              </>
            )}
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3.5">
            <Fact label="Clips" value={whole(c.stats.submissions)} />
            <Fact label="Clippers" value={whole(c.stats.clippers)} />
            <Fact label="Views" value={compact(c.stats.approvedViews)} />
          </dl>
        </div>
      </Link>
      {footer && <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-4 py-3 sm:px-5">{footer}</div>}
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.8rem] text-dim">{label}</dt>
      <dd className="mt-0.5 tabular-nums text-[1.05rem] font-medium text-bone">{value}</dd>
    </div>
  );
}
