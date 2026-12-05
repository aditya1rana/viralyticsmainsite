import Image from "next/image";

const initials = (name: string) =>
  name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "V";

/**
 * A campaign's picture: the admin's photo, or the brand name on the signal banner when there is none.
 * Fills its parent, which sets the size and corner radius. Children are laid over the picture.
 */
export function CampaignArt({
  name,
  imageUrl,
  sizes = "(min-width: 1280px) 30vw, (min-width: 640px) 50vw, 100vw",
  priority = false,
  children,
}: {
  name: string;
  imageUrl: string | null;
  sizes?: string;
  priority?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={`absolute inset-0 overflow-hidden ${imageUrl ? "bg-panel-2" : "vx-banner"}`}>
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={imageUrl.startsWith("blob:")}
          className="object-cover"
        />
      ) : (
        // No photo yet: the brand's initials, large and quiet, so the overlaid name stays the headline.
        <span aria-hidden className="display absolute inset-0 grid place-items-center pb-[12%] text-[clamp(4rem,9vw,7rem)] leading-none text-bone/[0.13]">
          {initials(name)}
        </span>
      )}
      {/* Keeps overlaid text readable on any photo. */}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(8,8,8,.55),rgba(8,8,8,0)_32%,rgba(8,8,8,0)_50%,rgba(8,8,8,.88))]" />
      {children}
    </div>
  );
}
