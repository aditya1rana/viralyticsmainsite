import { siDiscord, siInstagram, siTiktok, siX, siYoutube, siYoutubeshorts } from "simple-icons";

const icons = {
  instagram: siInstagram,
  tiktok: siTiktok,
  youtube: siYoutube,
  shorts: siYoutubeshorts,
  x: siX,
  discord: siDiscord,
} as const;

export type Platform = keyof typeof icons;

export const platformNames: Record<Platform, string> = {
  instagram: "Instagram Reels",
  tiktok: "TikTok",
  youtube: "YouTube",
  shorts: "YouTube Shorts",
  x: "X",
  discord: "Discord",
};

/** Official brand glyphs (Simple Icons, CC0) rendered at their true proportions. */
export function PlatformIcon({
  name,
  className = "h-5 w-5",
  title,
}: {
  name: Platform;
  className?: string;
  title?: string;
}) {
  const icon = icons[name];
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d={icon.path} />
    </svg>
  );
}
