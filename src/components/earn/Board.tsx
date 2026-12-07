"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { CampaignCard as Card } from "@/lib/server/campaigns";
import { PlatformGlyph } from "./bits";
import { CampaignCard } from "./CampaignCard";
import type { PlatformKey } from "@/lib/platforms";
import { site } from "@/lib/site";
import { useLastVisit } from "@/components/app/NewSince";

const FILTERS: { key: "ALL" | PlatformKey; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "TIKTOK", label: "TikTok" },
  { key: "INSTAGRAM_REELS", label: "Instagram" },
  { key: "YOUTUBE_SHORTS", label: "YouTube" },
];
const SORTS = { budget: "Most budget left", cpm: "Highest rate", new: "Newest" } as const;
type Sort = keyof typeof SORTS;

/**
 * The live campaign grid with platform filter and sort. Cards come prerendered from the server cache.
 * With `seenKey`, campaigns that went live since this browser last opened the page are marked New.
 */
export function Board({ campaigns, hrefBase = "/earn", seenKey }: { campaigns: Card[]; hrefBase?: string; seenKey?: string }) {
  const lastVisit = useLastVisit(seenKey);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("ALL");
  const [sort, setSort] = useState<Sort>("budget");

  const shown = useMemo(() => {
    const list = campaigns.filter((c) => filter === "ALL" || !c.platforms.length || c.platforms.includes(filter));
    return list.toSorted((a, b) => {
      if (sort === "cpm") return (b.cpm ?? 0) - (a.cpm ?? 0);
      if (sort === "new") return +new Date(b.createdAt) - +new Date(a.createdAt);
      return (b.stats.remaining ?? 0) - (a.stats.remaining ?? 0);
    });
  }, [campaigns, filter, sort]);

  // Nothing live at all: filters and sort would do nothing, so only say where new campaigns appear.
  if (!campaigns.length) {
    return (
      <div className="rounded-[20px] border border-dashed border-line-2 px-6 py-14 text-center">
        <p className="text-lg text-bone">No campaigns are live right now.</p>
        <p className="mt-2 text-mute">
          New ones are announced in the{" "}
          <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="text-bone underline decoration-line-2 underline-offset-4 hover:text-signal">
            Discord
          </a>{" "}
          first. Check back soon.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Filter by platform" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const on = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setFilter(f.key)}
                className={`relative inline-flex h-10 items-center gap-2 rounded-full px-4 text-[0.9rem] transition-colors ${
                  on ? "text-ink" : "border border-line-2 text-mute hover:text-bone"
                }`}
              >
                {on && <motion.span layoutId="board-filter" className="absolute inset-0 rounded-full bg-bone" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative flex items-center gap-2">
                  {f.key !== "ALL" && <PlatformGlyph platform={f.key} className="h-3.5 w-3.5" />}
                  {f.label}
                </span>
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-[0.9rem] text-mute">
          <span className="hidden sm:inline">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field !h-10 !w-auto !rounded-full !bg-transparent">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>

      {shown.length ? (
        <motion.ul layout className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((c, i) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <CampaignCard c={c} priority={i < 3} href={`${hrefBase}/${c.id}`} isNew={lastVisit != null && +new Date(c.startsAt ?? c.createdAt) > lastVisit} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <div className="mt-6 rounded-[20px] border border-dashed border-line-2 px-6 py-14 text-center">
          <p className="text-lg text-bone">No live campaigns on {FILTERS.find((f) => f.key === filter)?.label} right now.</p>
          <p className="mt-2 text-mute">Try another platform, or check back soon.</p>
        </div>
      )}
    </div>
  );
}
