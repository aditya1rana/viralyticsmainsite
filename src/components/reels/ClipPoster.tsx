import Image from "next/image";
import { PlatformIcon, type Platform } from "@/components/brand/PlatformIcon";
import { reelSrc, type Reel } from "@/content/reels";

export const reelPlatform: Record<Reel["platform"], Platform> = { instagram: "instagram", youtube: "shorts", tiktok: "tiktok" };

/**
 * A real clip from the network, as a still: its poster frame in a 9:16 frame.
 * Used wherever the site needs to show "a clip" (diagrams, the hero tunnel), so it shows the real work.
 */
export function ClipPoster({
  reel,
  platform,
  sizes = "120px",
  eager = false,
  className = "",
}: {
  reel: Reel;
  /** Show a platform badge in the corner. Defaults to none. */
  platform?: Platform | "own";
  sizes?: string;
  /** Load at once (above the fold) instead of when scrolled near. */
  eager?: boolean;
  className?: string;
}) {
  const badge = platform === "own" ? reelPlatform[reel.platform] : platform;
  return (
    <div className={`relative aspect-[9/16] w-full overflow-hidden rounded-[10px] bg-panel-2 ${className}`}>
      <Image src={reelSrc(reel).poster} alt="" fill sizes={sizes} loading={eager ? "eager" : "lazy"} className="object-cover" />
      {badge && (
        <span className="absolute bottom-[6%] left-[8%] grid aspect-square w-[22%] max-w-6 place-items-center rounded-full bg-ink/75">
          <PlatformIcon name={badge} className="h-[58%] w-[58%] text-bone" />
        </span>
      )}
    </div>
  );
}
