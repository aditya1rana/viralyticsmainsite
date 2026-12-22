import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { platformInfo, type PlatformKey } from "@/lib/platforms";

export function PlatformGlyph({ platform, className = "h-4 w-4" }: { platform: PlatformKey; className?: string }) {
  const info = platformInfo[platform];
  if (info.icon) return <PlatformIcon name={info.icon} className={className} title={info.label} />;
  return (
    <span title={info.label} className="label grid h-4 min-w-4 place-items-center rounded bg-bone/10 px-1 text-[0.6rem] text-bone">
      {info.short.slice(0, 2)}
    </span>
  );
}

export function PlatformRow({ platforms, className = "" }: { platforms: PlatformKey[]; className?: string }) {
  if (!platforms.length) return <span className={`label text-mute ${className}`}>Any platform</span>;
  return (
    <span className={`flex items-center gap-2 text-bone/80 ${className}`}>
      {platforms.map((p) => (
        <PlatformGlyph key={p} platform={p} />
      ))}
    </span>
  );
}

export function Avatar({ src, name, size = 28 }: { src: string | null; name: string; size?: number }) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  return src ? (
    // Discord CDN avatars are tiny and already sized; next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full bg-panel-3 object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-panel-3 font-medium text-mute"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {initial}
    </span>
  );
}

const tones = {
  live: "bg-go/10 text-go",
  warn: "bg-flare/10 text-flare",
  bad: "bg-blood/15 text-[#ff7a5c]",
  quiet: "bg-bone/[0.06] text-mute",
  hot: "bg-signal/12 text-signal",
} as const;

export function Pill({ tone = "quiet", children, dot = false }: { tone?: keyof typeof tones; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={`label inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 ${tones[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

const statusTone: Record<string, keyof typeof tones> = {
  ACTIVE: "live", APPROVED: "live", VERIFIED: "live", COMPLETED: "live",
  PENDING: "warn", PAUSED: "warn", PROCESSING: "warn", FLAGGED: "hot",
  OPEN: "warn", IN_PROGRESS: "warn", AWAITING_RESPONSE: "warn", RESOLVED: "live", ON_HOLD: "quiet", UNVERIFIED: "quiet",
  REJECTED: "bad", FAILED: "bad", DENIED: "bad", SUSPENDED: "bad", CANCELLED: "quiet", CLOSED: "quiet", ARCHIVED: "quiet", DRAFT: "quiet", DISCONNECTED: "quiet",
};
const statusText: Record<string, string> = { ACTIVE: "Live", VERIFIED: "Verified", PENDING: "Pending", FLAGGED: "Flagged", CLOSED: "Ended", ARCHIVED: "Archived" };

/** `label` replaces the usual word, for things whose states read differently (a closed ticket isn't "Ended"). */
export function StatusPill({ status, label: given }: { status: string; label?: string }) {
  const label = given ?? statusText[status] ?? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ");
  return (
    <Pill tone={statusTone[status] ?? "quiet"} dot={status === "ACTIVE"}>
      {label}
    </Pill>
  );
}

/** Square tile with the brand's initial, used where a campaign has no artwork. */
export function BrandTile({ name, size = 40 }: { name: string; size?: number }) {
  const letters = name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "V";
  return (
    <span
      aria-hidden
      className="display grid shrink-0 place-items-center rounded-xl border border-line-2 bg-panel-2 text-bone"
      style={{ width: size, height: size, fontSize: size * 0.36, lineHeight: 1 }}
    >
      {letters}
    </span>
  );
}
