"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import type { PlatformKey } from "@/lib/platforms";
import { PlatformGlyph } from "@/components/earn/bits";
import { useEdgeFade } from "@/components/app/EdgeFade";
import { compact } from "@/lib/format";

export type BestVideo = { id: string; href: string; thumb: string; views: number; platform: PlatformKey; by: string | null };

/**
 * The most watched videos as their own frames, best first. Platforms expire these pictures, so one that no
 * longer loads is dropped, and the whole strip goes when fewer than three are left.
 */
export function BestVideos({ videos, title = "Most watched" }: { videos: BestVideo[]; title?: string }) {
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const track = useRef<HTMLUListElement>(null);
  useEdgeFade(track);
  const shown = videos.filter((v) => !gone.has(v.id));
  if (shown.length < 3) return null;
  return (
    <section data-dm className="drule mt-14 min-w-0 pt-5">
      <h2 className="wide mb-5 text-[1.25rem] font-semibold leading-snug text-bone">{title}</h2>
      <ul ref={track} className="edge-fade dm-list flex snap-x snap-mandatory gap-3 overflow-x-auto sm:gap-4 [&>*]:w-[42%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-[24%] lg:[&>*]:w-[calc((100%-80px)/6)]">
        {shown.map((v, i) => (
          <li key={v.id}>
            <a href={v.href} target="_blank" rel="noopener noreferrer" className="group block" aria-label={`Watch number ${i + 1}: ${compact(v.views)} views${v.by ? ` by @${v.by}` : ""}`}>
              <span className="relative block aspect-[9/16] overflow-hidden rounded-[12px] bg-panel-3">
                {/* Platform pictures come from many hosts and expire; next/image would add nothing here. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={v.thumb}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setGone((s) => new Set(s).add(v.id))}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                />
                <span aria-hidden className="absolute inset-0 grid place-items-center bg-ink/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Play className="h-7 w-7 fill-current text-bone" />
                </span>
              </span>
              <span className="mt-3 flex items-baseline gap-1.5">
                <span className="display text-[1.5rem] leading-none text-bone">{compact(v.views)}</span>
                <span className="text-[0.875rem] text-mute">views</span>
              </span>
              <span className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[0.875rem] text-dim">
                <PlatformGlyph platform={v.platform} className="h-3.5 w-3.5 shrink-0" />
                {v.by && <span className="truncate">@{v.by}</span>}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
