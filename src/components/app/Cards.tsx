import Link from "next/link";
import { CircleCheck, Clock3, CircleX, Plus } from "lucide-react";
import type { Dashboard } from "@/lib/server/clipper";
import { Avatar } from "@/components/earn/bits";
import { compact, money, whole } from "@/lib/format";

type Viewer = { name: string; username: string; avatarUrl: string | null };

const since = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }) : null);

/** Avatar, name, approval rate and the three account totals. Used on Home and Profile. */
export function ProfileCard({ viewer, d, children, className = "" }: { viewer: Viewer; d: Dashboard; children?: React.ReactNode; className?: string }) {
  const rate = d.approvalRate;
  const tiles = [
    { label: "Followers", value: compact(d.followers), href: "/app/accounts" },
    { label: "Accounts", value: whole(d.verifiedAccounts), href: "/app/accounts", add: true },
    { label: "Campaigns", value: whole(d.campaigns), href: "/app/campaigns" },
  ];
  return (
    <section className={`vx-banner relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-line p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start gap-4 sm:gap-5">
        <div className="rounded-[20px] bg-panel-3 p-1 ring-1 ring-line-2">
          <div className="overflow-hidden rounded-[16px]">
            <Avatar src={viewer.avatarUrl} name={viewer.name} size={88} />
          </div>
        </div>
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="display truncate text-[1.6rem] leading-tight text-bone">{viewer.name}</h2>
          <p className="mt-1 text-[0.9375rem] text-mute">@{viewer.username}</p>
          {d.memberSince && <p className="text-[0.9375rem] text-dim">Clipping since {since(d.memberSince)}</p>}
          <p className="mt-3">
            {rate == null ? (
              <span className="inline-flex h-7 items-center rounded-full border border-line-2 px-3 text-[0.85rem] text-mute">No clips reviewed yet</span>
            ) : (
              <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-go/10 px-3 text-[0.85rem] text-go">
                <CircleCheck className="h-3.5 w-3.5" aria-hidden />
                Approval rate {Math.round(rate * 1000) / 10}%
              </span>
            )}
          </p>
        </div>
        {children}
      </div>
      <dl className="mt-8 grid grid-cols-3 gap-2.5">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="group rounded-2xl border border-line bg-ink/55 p-3.5 transition-colors hover:border-line-2 sm:p-4">
            <dt className="flex items-center gap-1.5 text-[0.85rem] text-mute">
              {t.label}
              {t.add && <Plus className="h-3.5 w-3.5 text-go opacity-70 group-hover:opacity-100" aria-label="Connect another" />}
            </dt>
            <dd className="display mt-1.5 text-[1.45rem] leading-none text-bone">{t.value}</dd>
          </Link>
        ))}
      </dl>
    </section>
  );
}

/** Lifetime estimate, what's still unpaid, and a way into campaigns. */
export function EarningsCard({ d, className = "" }: { d: Dashboard; className?: string }) {
  return (
    <section className={`vx-money flex flex-col justify-between rounded-[22px] border border-line p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[0.9375rem] text-mute">Total earnings</p>
          <p className="display mt-2 text-[clamp(2.4rem,4vw,3.2rem)] leading-none tabular-nums text-go">{money(d.estimated, "USD", { cents: true })}</p>
        </div>
        <Link href="/app/campaigns" className="inline-flex h-11 items-center rounded-full bg-go px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-[#5ce89b]">
          My campaigns
        </Link>
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-4 text-[0.9rem]">
        <div>
          <dt className="text-mute">Not paid yet</dt>
          <dd className="mt-1 tabular-nums text-bone">{money(d.unpaid, "USD", { cents: true })}</dd>
        </div>
        <div>
          <dt className="text-mute">On the way</dt>
          <dd className="mt-1 tabular-nums text-bone">{money(d.owed, "USD", { cents: true })}</dd>
        </div>
        <div>
          <dt className="text-mute">Paid out</dt>
          <dd className="mt-1 tabular-nums text-bone">{money(d.paid, "USD", { cents: true })}</dd>
        </div>
      </dl>
    </section>
  );
}

const CHIPS = {
  approved: { icon: CircleCheck, cls: "bg-go/10 text-go", word: "approved" },
  pending: { icon: Clock3, cls: "bg-flare/10 text-flare", word: "in review" },
  rejected: { icon: CircleX, cls: "bg-blood/15 text-[#ff7a5c]", word: "rejected" },
} as const;

/** Big number with approved / in review / rejected chips. Icon and word carry the state, not color alone. */
export function SplitStat({ label, total, parts, format = compact, href }: { label: string; total: number; parts: Record<keyof typeof CHIPS, number>; format?: (n: number) => string; href: string }) {
  return (
    <Link href={href} className="group flex flex-col rounded-[22px] border border-line bg-panel p-5 transition-colors hover:border-line-2">
      <p className="text-[0.9375rem] text-mute">{label}</p>
      <p className="display mt-2 text-[2.1rem] leading-none text-bone">{format(total)}</p>
      <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {(Object.keys(CHIPS) as (keyof typeof CHIPS)[]).map((k) => {
          const { icon: Icon, cls, word } = CHIPS[k];
          return (
            <li key={k} title={`${format(parts[k])} ${word}`} className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[0.85rem] tabular-nums ${cls}`}>
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {format(parts[k])}
              <span className="sr-only">{word}</span>
            </li>
          );
        })}
      </ul>
    </Link>
  );
}
