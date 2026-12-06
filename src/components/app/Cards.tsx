import Link from "next/link";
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
    { label: "Accounts", value: whole(d.verifiedAccounts), href: "/app/accounts" },
    { label: "Campaigns", value: whole(d.campaigns), href: "/app/campaigns" },
  ];
  return (
    <section className={`flex flex-col justify-between rounded-[22px] bg-panel p-5 ring-1 ring-line sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-center gap-4 sm:gap-5">
        <Avatar src={viewer.avatarUrl} name={viewer.name} size={72} />
        <div className="min-w-0 flex-1">
          <h2 className="display truncate text-[1.5rem] leading-tight text-bone">{viewer.name}</h2>
          <p className="mt-0.5 truncate text-[0.9375rem] text-mute">
            @{viewer.username}
            {d.memberSince && <span className="text-dim">, clipping since {since(d.memberSince)}</span>}
          </p>
        </div>
        {children}
      </div>
      <p className="mt-5 text-[0.9375rem] text-mute">
        {rate == null ? (
          "No clips reviewed yet."
        ) : (
          <>
            <span className="tabular-nums text-bone">{Math.round(rate * 1000) / 10}%</span> of your reviewed clips were approved.
          </>
        )}
      </p>
      <dl className="mt-6 grid grid-cols-3 divide-x divide-line border-t border-line pt-5">
        {tiles.map((t, i) => (
          <Link key={t.label} href={t.href} className={`group block ${i === 0 ? "pr-4" : "px-4"}`}>
            <dt className="text-[0.875rem] text-mute transition-colors group-hover:text-bone">{t.label}</dt>
            <dd className="display mt-1.5 text-[1.6rem] leading-none tabular-nums text-bone">{t.value}</dd>
          </Link>
        ))}
      </dl>
    </section>
  );
}

/** Lifetime estimate, what's still unpaid, and a way into campaigns. */
export function EarningsCard({ d, className = "" }: { d: Dashboard; className?: string }) {
  const rows = [
    { label: "Not paid yet", value: d.unpaid },
    { label: "On the way", value: d.owed },
    { label: "Paid out", value: d.paid },
  ];
  return (
    <section className={`flex flex-col justify-between rounded-[22px] bg-panel p-5 ring-1 ring-line sm:p-6 ${className}`}>
      <div>
        <p className="text-[0.9375rem] text-mute">Total earnings</p>
        <p className="display mt-2.5 text-[clamp(2.4rem,4vw,3.3rem)] leading-none tabular-nums text-bone">{money(d.estimated, "USD", { cents: true })}</p>
      </div>
      <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-line pt-5 text-[0.9rem]">
        {rows.map((r) => (
          <div key={r.label} className="min-w-0">
            <dt className="truncate text-mute">{r.label}</dt>
            <dd className="mt-1 truncate tabular-nums text-bone">{money(r.value, "USD", { cents: true })}</dd>
          </div>
        ))}
      </dl>
      <Link href="/app/campaigns" className="mt-6 inline-flex h-11 w-fit items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-ember">
        My campaigns
      </Link>
    </section>
  );
}

const PARTS = [
  { key: "approved", word: "approved", color: "bg-go" },
  { key: "pending", word: "in review", color: "bg-flare" },
  { key: "rejected", word: "rejected", color: "bg-[#ef7a62]" },
] as const;

/**
 * Big number with a bar split into approved, in review and rejected. The legend names every part,
 * so the colours are never the only way to tell them apart.
 */
export function SplitStat({ label, total, parts, format = compact, href }: { label: string; total: number; parts: Record<(typeof PARTS)[number]["key"], number>; format?: (n: number) => string; href: string }) {
  const sum = PARTS.reduce((n, p) => n + parts[p.key], 0);
  return (
    <Link href={href} className="group flex flex-col rounded-[22px] bg-panel p-5 ring-1 ring-line transition-shadow hover:ring-line-2">
      <p className="text-[0.9375rem] text-mute">{label}</p>
      <p className="display mt-2 text-[2.2rem] leading-none tabular-nums text-bone">{format(total)}</p>
      <div className="mt-auto pt-5">
        <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-bone/[0.06]" aria-hidden>
          {sum > 0 && PARTS.map((p) => parts[p.key] > 0 && <span key={p.key} className={`${p.color} rounded-full`} style={{ flexGrow: parts[p.key] }} />)}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.85rem] text-mute">
          {PARTS.map((p) => (
            <li key={p.key} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${p.color}`} aria-hidden />
              <span className="tabular-nums text-bone">{format(parts[p.key])}</span> {p.word}
            </li>
          ))}
        </ul>
      </div>
    </Link>
  );
}
