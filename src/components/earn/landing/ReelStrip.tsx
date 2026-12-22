import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { reelSrc, type Reel } from "@/content/reels";

const icon = { instagram: "instagram", tiktok: "tiktok", youtube: "shorts" } as const;
const name = { instagram: "Reels", tiktok: "TikTok", youtube: "Shorts" } as const;

/**
 * Real clips posted by the network, drifting past as covers. One CSS transform on one track, so it
 * costs almost nothing; it stops for reduced motion. Covers load lazily.
 */
export function ReelStrip({ reels, back = false }: { reels: Reel[]; /** Drift the other way. */ back?: boolean }) {
  // Twice over, so the loop has no gap.
  const row = [...reels, ...reels];
  return (
    <div className="relative overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <ul className={`marquee-track [--speed:60s] hover:[animation-play-state:paused] ${back ? "[animation-direction:reverse]" : ""}`} aria-label="Clips posted by Viralytics clippers">
        {row.map((r, i) => (
          <li
            key={`${r.id}-${i}`}
            aria-hidden={i >= reels.length}
            className="relative mr-3 aspect-[9/16] w-[150px] shrink-0 overflow-hidden rounded-[14px] bg-panel transition-[scale] duration-500 ease-[var(--ease-out-expo)] hover:scale-[1.04] sm:w-[190px]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={reelSrc(r).poster} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-ink/90 to-transparent p-3 pt-10 text-[0.78rem] text-bone">
              <PlatformIcon name={icon[r.platform]} className="h-3.5 w-3.5" />
              {name[r.platform]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
