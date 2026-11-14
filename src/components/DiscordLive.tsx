import { Suspense } from "react";
import { getDiscordStats } from "@/lib/discord";
import { site } from "@/lib/site";
import { PlatformIcon } from "./brand/PlatformIcon";
import { Counter } from "./ui/Counter";

const fmt = (n: number) => n.toLocaleString("en-US");

async function InlineInner() {
  const stats = await getDiscordStats();
  return stats ? (
    <span>
      <span className="tabular-nums text-bone">{fmt(stats.members)}</span> members ·{" "}
      <span className="tabular-nums text-bone">{fmt(stats.online)}</span> online now
    </span>
  ) : (
    <span>{site.clippersLabel} clippers in the community</span>
  );
}

async function LinkInner() {
  const stats = await getDiscordStats();
  return <span className="tabular-nums text-dim">{stats ? fmt(stats.members) : site.clippersLabel}</span>;
}

/** Live Discord numbers (public invite API, refreshed every few minutes). Falls back to the static figure. */
export function DiscordLive({ variant = "link", className = "" }: { variant?: "link" | "inline"; className?: string }) {
  if (variant === "inline") {
    return (
      <span className={className}>
        <Suspense fallback={<span>{site.clippersLabel} clippers in the community</span>}>
          <InlineInner />
        </Suspense>
      </span>
    );
  }
  return (
    <a
      href={site.discordUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex h-11 items-center gap-2 px-2 text-[0.9rem] text-mute transition-colors hover:text-bone ${className}`}
    >
      <PlatformIcon name="discord" className="h-4 w-4" />
      <span>Discord</span>
      <Suspense fallback={<span className="text-dim">{site.clippersLabel}</span>}>
        <LinkInner />
      </Suspense>
    </a>
  );
}

async function CountInner() {
  const stats = await getDiscordStats();
  return stats ? <Counter to={stats.members} /> : <Counter to={site.clippers} suffix="+" />;
}

/** Animated count of members in the Viralytics Discord, live. */
export function LiveClipperCount() {
  return (
    <Suspense fallback={<Counter to={site.clippers} suffix="+" />}>
      <CountInner />
    </Suspense>
  );
}
