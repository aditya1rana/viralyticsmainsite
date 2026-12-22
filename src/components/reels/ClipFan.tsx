import type { Platform } from "@/components/brand/PlatformIcon";
import { ClipPoster } from "@/components/reels/ClipPoster";
import type { Reel } from "@/content/reels";

/** Three real clips held like cards. They spread when the row around them (a `group`) is pointed at or pressed. */
export function ClipFan({ items }: { items: { reel: Reel; platform?: Platform }[] }) {
  const pose = [
    "z-0 -rotate-6 -translate-x-[34%] group-hover:-translate-x-[78%] group-hover:-rotate-12 group-active:-translate-x-[60%]",
    "z-10 group-hover:-translate-y-2 group-hover:scale-105",
    "z-0 rotate-6 translate-x-[34%] group-hover:translate-x-[78%] group-hover:rotate-12 group-active:translate-x-[60%]",
  ];
  return (
    <span aria-hidden className="relative ml-[5vw] mr-[6vw] block aspect-[9/16] w-[17vw] max-w-[116px] sm:mr-[104px]">
      {items.map((it, i) => (
        <span key={i} className={`absolute inset-0 transition-transform duration-700 ease-[var(--ease-out-expo)] ${pose[i]}`}>
          <ClipPoster reel={it.reel} platform={it.platform} sizes="120px" className="shadow-[0_14px_40px_-12px_rgba(0,0,0,0.9)]" />
        </span>
      ))}
    </span>
  );
}
