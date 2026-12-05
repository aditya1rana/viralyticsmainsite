"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/**
 * A clip's thumbnail, filling its frame. Instagram and TikTok thumbnail links expire after a while,
 * so a broken or missing image falls back to a plain frame instead of a broken-image icon.
 */
export function ClipThumb({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span aria-hidden className="absolute inset-0 grid place-items-center bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,90,31,0.14),transparent_60%),var(--panel-2)]">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-bone/[0.07] text-bone/50">
          <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
        </span>
      </span>
    );
  }
  return (
    // Third-party CDN thumbnails with short-lived signed URLs: next/image can't cache them usefully.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
  );
}
