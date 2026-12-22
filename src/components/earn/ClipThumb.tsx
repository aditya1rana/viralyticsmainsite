"use client";

import { useState } from "react";
import type { PlatformKey } from "@/lib/platforms";
import { PlatformGlyph } from "./bits";

/** A clip's own frame from its platform, or the platform's mark when there is none or the link has expired. Fills its parent. */
export function ClipThumb({ src, platform }: { src: string | null; platform: PlatformKey }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className="absolute inset-0 grid place-items-center bg-panel-3 text-mute">
        <PlatformGlyph platform={platform} className="h-[34%] max-h-10 w-[34%] max-w-10" />
      </span>
    );
  }
  return (
    // Platform CDN thumbnails come from many hosts and expire; next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover" />
  );
}
