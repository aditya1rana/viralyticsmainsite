import Link from "next/link";
import type { AdminCampaignRow } from "@/lib/server/admin";
import { CampaignArt } from "@/components/campaign/Art";
import { Meter } from "@/components/earn/Meter";
import { Pill, PlatformRow, StatusPill } from "@/components/earn/bits";
import { rateLine } from "@/components/earn/CampaignCard";
import { compact, money, whole } from "@/lib/format";

/**
 * A campaign for staff: its picture, then its name, rate, budget and the numbers staff work from, with no box
 * around them. On phones the picture sits beside the name, so more campaigns fit a screen. `href` is where the
 * picture and name lead; `footer` holds the buttons, kept outside the link so each stays its own control.
 */
export function AdminCampaignCard({ c, href, footer }: { c: AdminCampaignRow; href: string; footer?: React.ReactNode }) {
  const rate = rateLine(c);
  const ended = c.status === "CLOSED" || c.status === "ARCHIVED";
  const left = Math.max(0, c.stats.remaining ?? 0);
  const facts = [
    { l: "Clips", v: whole(c.stats.submissions) },
    { l: "Clippers", v: whole(c.stats.clippers) },
    { l: "Views", v: compact(c.stats.approvedViews) },
  ];
  return (
    <li className={`flex h-full flex-col border-b border-line pb-6 transition-opacity duration-300 sm:border-b-0 sm:pb-0 ${ended ? "opacity-65 focus-within:opacity-100 hover:opacity-100" : ""}`}>
      <Link href={href} className="group flex flex-1 flex-col">
        <div className="grid grid-cols-[104px_minmax(0,1fr)] items-start gap-x-4 sm:block">
          <div className="relative aspect-square overflow-hidden rounded-[14px] sm:aspect-[16/9]">
            <div className="absolute inset-0 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]">
              <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 1280px) 30vw, (min-width: 640px) 50vw, 104px" />
            </div>
          </div>
          <div className="min-w-0 sm:mt-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {c.over ? <Pill tone="warn">End date passed</Pill> : <StatusPill status={c.status} />}
              {c.toReview > 0 && <span className="text-[0.9rem] font-medium text-signal">{whole(c.toReview)} to review</span>}
              <PlatformRow platforms={c.platforms} className="ml-auto text-mute" />
            </p>
            <h2 className="wide mt-2.5 line-clamp-2 text-[1.25rem] font-semibold leading-[1.15] text-bone transition-colors group-hover:text-signal">{c.name}</h2>
            <p className="mt-1 truncate text-[0.9375rem] text-mute">{c.brandName || "No brand set"}</p>
          </div>
        </div>
        <p className="mt-4 flex items-baseline gap-2">
          <span className="display text-[1.5rem] leading-none text-bone">{rate.big}</span>
          <span className="text-[0.9rem] text-mute">{rate.small}</span>
        </p>
        {c.budget != null && <Meter value={c.stats.progress} height={14} className="mt-3.5" />}
        <p className="mt-2.5 text-[0.9rem] text-mute">
          {c.budget != null ? (
            <>
              <span className="tabular-nums text-bone">{money(left, c.currency)}</span> left of {money(c.budget, c.currency)}
            </>
          ) : (
            <>
              <span className="tabular-nums text-bone">{money(c.stats.spent, c.currency)}</span> earned, no budget cap
            </>
          )}
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {facts.map((f) => (
            <div key={f.l}>
              <dt className="text-[0.875rem] text-dim">{f.l}</dt>
              <dd className="mt-0.5 text-[1.125rem] font-medium tabular-nums text-bone">{f.v}</dd>
            </div>
          ))}
        </dl>
      </Link>
      {footer && <div className="mt-5 flex flex-wrap items-center gap-2">{footer}</div>}
    </li>
  );
}
