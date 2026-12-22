"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, TrendingUp } from "lucide-react";
import { checkViewSyncAction, startViewSyncAction } from "@/app/actions/admin";
import { Result } from "@/components/app/ui";
import type { ActionResult } from "@/lib/server/result";
import type { SyncRun, SyncStart } from "@/lib/server/viewSync";

// Same two options as the bot dashboard: "Sync views" skips clips that don't need it (to save Apify
// credit), "Full refresh" checks every clip. YouTube is saved at once; Instagram, TikTok and X are Apify
// runs this page checks on every few seconds until they finish, then the page reloads its numbers.

const POLL_MS = 8_000;
const PLATFORM_NAMES: Record<SyncRun["platform"], string> = { INSTAGRAM_REELS: "Instagram", TIKTOK: "TikTok", X_VIDEOS: "X" };
// A campaign sync survives a reload: unfinished runs are kept here and picked up again.
const storeKey = (campaignId: string) => `vx-view-sync:${campaignId}`;
type Saved = { runs: SyncRun[]; totals: Totals; startedAt: number };
type Totals = { updated: number; unavailable: number; failed: number; skipped: number; notes: string[] };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function summary(t: Totals, start?: SyncStart): ActionResult {
  if (start && start.total === 0 && !start.unavailable) {
    if (start.skippedReasons.ended) return { ok: true, message: "This campaign has ended, so Sync views skipped it. Use Full refresh to update it anyway." };
    if (start.skipped) return { ok: true, message: `Nothing needed refreshing: ${plural(start.skipped, "clip")} were updated in the last 3 hours or are older than 21 days. Use Full refresh to check them anyway.` };
    return { ok: true, message: "There are no clips to refresh." };
  }
  const parts = [t.updated ? `${plural(t.updated, "clip")} gained views` : "no view changes"];
  if (t.unavailable) parts.push(`${t.unavailable} couldn't be found (deleted, private or not a video)`);
  if (t.failed) parts.push(`${t.failed} couldn't be read this time`);
  if (t.skipped) parts.push(`${t.skipped} skipped to save credit`);
  const done = `Views updated: ${parts.join(", ")}.`;
  return t.notes.length ? { ok: false, error: `${done} ${t.notes.join(" ")}` } : { ok: true, message: done };
}

function useViewSync(campaignId: string, remember: boolean) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [waitingOn, setWaitingOn] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const alive = useRef(true);

  const follow = useCallback(
    async (runs: SyncRun[], totals: Totals, startedAt: number) => {
      let pending = runs;
      setBusy(true);
      const save = () => {
        if (!remember) return;
        if (pending.length) localStorage.setItem(storeKey(campaignId), JSON.stringify({ runs: pending, totals, startedAt } satisfies Saved));
        else localStorage.removeItem(storeKey(campaignId));
      };
      save();
      while (pending.length && alive.current) {
        const names = [...new Set(pending.map((r) => PLATFORM_NAMES[r.platform]))];
        setWaitingOn(names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);
        await new Promise((r) => setTimeout(r, POLL_MS));
        if (!alive.current) return;
        const still: SyncRun[] = [];
        for (const run of pending) {
          const res = await checkViewSyncAction(campaignId, run);
          if (!res.ok) {
            totals.failed += run.ids.length;
            totals.notes.push(res.error);
          } else if (res.data?.state === "done") {
            totals.updated += res.data.updated;
            totals.unavailable += res.data.unavailable;
            if (res.data.note) totals.notes.push(res.data.note);
          } else still.push(run);
        }
        pending = still;
        save();
      }
      if (!alive.current) return;
      setWaitingOn(null);
      setBusy(false);
      setResult(summary(totals));
      router.refresh();
    },
    [campaignId, remember, router],
  );

  // Pick up a campaign sync that was still running when the page was left.
  useEffect(() => {
    alive.current = true;
    let resume: ReturnType<typeof setTimeout> | undefined;
    if (remember) {
      try {
        const saved = JSON.parse(localStorage.getItem(storeKey(campaignId)) || "null") as Saved | null;
        if (saved?.runs?.length && Date.now() - saved.startedAt < 30 * 60_000) {
          resume = setTimeout(() => void follow(saved.runs, saved.totals, saved.startedAt), 0);
        } else localStorage.removeItem(storeKey(campaignId));
      } catch {
        localStorage.removeItem(storeKey(campaignId));
      }
    }
    return () => {
      alive.current = false;
      clearTimeout(resume);
    };
  }, [campaignId, remember, follow]);

  const start = async (mode: "smart" | "full", ids?: string[]) => {
    setBusy(true);
    setResult(null);
    const res = await startViewSyncAction(campaignId, mode, ids);
    if (!res.ok || !res.data) {
      setBusy(false);
      setResult(res.ok ? null : { ok: false, error: res.error });
      return;
    }
    const s = res.data;
    const totals: Totals = { updated: s.updated, unavailable: s.unavailable, failed: s.failed, skipped: s.skipped, notes: [...s.notes] };
    if (!s.runs.length) {
      setBusy(false);
      setResult(summary(totals, s));
      if (s.updated) router.refresh();
      return;
    }
    if (s.updated) router.refresh(); // YouTube numbers are already in
    await follow(s.runs, totals, Date.now());
  };

  return { busy, waitingOn, result, start };
}

/** The campaign's "Sync views" and "Full refresh" buttons, with progress and the outcome. */
export function SyncViewsButtons({ campaignId }: { campaignId: string }) {
  const { busy, waitingOn, result, start } = useViewSync(campaignId, true);
  return (
    // `contents` lets the progress line and the outcome take a full row of the header they sit in.
    <div className="contents">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => start("full")}
          disabled={busy}
          className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone transition-colors hover:border-bone/40 disabled:opacity-50"
          title="Check every clip, even ones that were updated recently or have stopped growing"
        >
          Full refresh
        </button>
        <button
          type="button"
          onClick={() => start("smart")}
          disabled={busy}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-ember disabled:opacity-60"
          title="Refresh views from Instagram, TikTok, YouTube and X, skipping clips that don't need it"
        >
          {busy ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden /> : <TrendingUp className="h-4 w-4" aria-hidden />}
          {busy ? "Syncing views…" : "Sync views"}
        </button>
      </div>
      {(busy || result) && (
        <div className="basis-full">
          {busy ? (
            <p role="status" className="text-[0.9375rem] text-mute">
              {waitingOn ? `YouTube is done. Waiting for ${waitingOn}, which usually takes 1 to 3 minutes. You can leave this page.` : "Reading the latest views…"}
            </p>
          ) : (
            <Result state={result} />
          )}
        </div>
      )}
    </div>
  );
}

/** Refreshes one clip's views, for the clip card. */
export function SyncClipButton({ campaignId, id }: { campaignId: string; id: string }) {
  const { busy, waitingOn, result, start } = useViewSync(campaignId, false);
  const label = busy ? (waitingOn ? `Waiting for ${waitingOn}…` : "Refreshing views…") : result ? (result.ok ? result.message : result.error) : "Refresh views from the platform";
  return (
    <button
      type="button"
      onClick={() => start("full", [id])}
      disabled={busy}
      className={`grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-bone/5 pointer-coarse:h-11 pointer-coarse:w-11 hover:text-bone disabled:opacity-60 ${result && !result.ok ? "text-[#ff9a80]" : "text-dim"}`}
      title={label}
    >
      <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} aria-hidden />
      <span className="sr-only">{label}</span>
    </button>
  );
}
