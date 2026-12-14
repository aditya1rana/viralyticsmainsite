"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Video, X } from "lucide-react";
import { planAnalyticsAction, saveAnalyticsAction } from "@/app/actions/clipper";
import { Result } from "@/components/app/ui";
import { AnalyticsFiles } from "@/components/analytics/AnalyticsFiles";
import type { ActionResult } from "@/lib/server/result";
import {
  fileKind,
  IMAGE_TYPES,
  MAX_RECORDING_BYTES,
  MAX_RECORDINGS,
  MAX_SCREENSHOT_BYTES,
  MAX_SCREENSHOTS,
  megabytes,
  VIDEO_TYPES,
  type AnalyticsFileKind,
} from "@/lib/clipAnalytics";

type Existing = { key: string; kind: AnalyticsFileKind; name: string; size: number; url: string };
type Picked = { id: string; file: File; kind: AnalyticsFileKind; preview: string | null };

/** Sends one file straight to storage with its signed link, reporting bytes sent as it goes. */
function put(url: string, file: File, type: string, onProgress: (sent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.send(file);
  });
}

/**
 * Upload or replace one clip's analytics: up to 10 screenshots of its analytics and audience
 * demographics, and optionally one screen recording. Kept files stay; removed ones are deleted when
 * the new set is sent.
 */
export function AnalyticsUpload({ submissionId, existing, note: savedNote, onDone }: { submissionId: string; existing: Existing[]; note: string | null; onDone?: () => void }) {
  const [keep, setKeep] = useState(() => existing.map((f) => f.key));
  const [picked, setPicked] = useState<Picked[]>([]);
  const [note, setNote] = useState(savedNote ?? "");
  const [progress, setProgress] = useState<number | null>(null);
  const [state, setState] = useState<ActionResult | null>(null);
  const [busy, start] = useTransition();
  const shotsInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  const kept = existing.filter((f) => keep.includes(f.key));
  const images = kept.filter((f) => f.kind === "image").length + picked.filter((p) => p.kind === "image").length;
  const videos = kept.filter((f) => f.kind === "video").length + picked.filter((p) => p.kind === "video").length;
  const working = busy || progress !== null;

  const add = (files: FileList | null) => {
    if (!files?.length) return;
    const problems: string[] = [];
    let n = images;
    let v = videos;
    const next: Picked[] = [];
    for (const file of Array.from(files)) {
      const kind = fileKind(file.type);
      if (!kind) problems.push(`${file.name} isn't a PNG, JPG or WebP screenshot, or an MP4, MOV or WebM recording.`);
      else if (kind === "image" && file.size > MAX_SCREENSHOT_BYTES) problems.push(`${file.name} is over ${megabytes(MAX_SCREENSHOT_BYTES)}.`);
      else if (kind === "video" && file.size > MAX_RECORDING_BYTES) problems.push(`${file.name} is over ${megabytes(MAX_RECORDING_BYTES)}. Trim the recording or record at a lower quality.`);
      else if (kind === "image" && n >= MAX_SCREENSHOTS) problems.push(`Up to ${MAX_SCREENSHOTS} screenshots. ${file.name} wasn't added.`);
      else if (kind === "video" && v >= MAX_RECORDINGS) problems.push("One screen recording at most. Remove the other one first.");
      else {
        if (kind === "image") n++;
        else v++;
        next.push({ id: crypto.randomUUID(), file, kind, preview: kind === "image" ? URL.createObjectURL(file) : null });
      }
    }
    setPicked((p) => [...p, ...next]);
    setState(problems.length ? { ok: false, error: problems.join(" ") } : null);
  };

  const unpick = (id: string) =>
    setPicked((list) => {
      const gone = list.find((p) => p.id === id);
      if (gone?.preview) URL.revokeObjectURL(gone.preview);
      return list.filter((p) => p.id !== id);
    });

  const send = () =>
    start(async () => {
      setState(null);
      if (images + videos === 0) {
        setState({ ok: false, error: "Add at least one screenshot or a screen recording." });
        return;
      }
      const plan = await planAnalyticsAction(
        submissionId,
        keep,
        picked.map((p) => ({ name: p.file.name, type: p.file.type, size: p.file.size })),
      );
      if (!plan.ok || !plan.data) {
        setState({ ok: false, error: plan.ok ? "Try again." : plan.error });
        return;
      }
      const targets = plan.data;
      const total = picked.reduce((n, p) => n + p.file.size, 0) || 1;
      const sent = new Array<number>(picked.length).fill(0);
      setProgress(0);
      try {
        // Three at a time: quick for a batch of screenshots, gentle on a phone's connection.
        let next = 0;
        const worker = async () => {
          while (next < picked.length) {
            const i = next++;
            await put(targets[i].url, picked[i].file, targets[i].type, (b) => {
              sent[i] = b;
              setProgress(sent.reduce((a, c) => a + c, 0) / total);
            });
          }
        };
        await Promise.all([worker(), worker(), worker()]);
      } catch {
        setProgress(null);
        setState({ ok: false, error: "An upload didn't go through. Check your connection and try again." });
        return;
      }
      const saved = await saveAnalyticsAction(
        submissionId,
        keep,
        picked.map((p, i) => ({ key: targets[i].key, name: p.file.name })),
        note,
      );
      setProgress(null);
      setState(saved);
      if (saved.ok) {
        picked.forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
        setPicked([]);
        onDone?.();
      }
    });

  return (
    <div className="space-y-4 rounded-2xl border border-line-2 bg-ink/40 p-4">
      <p className="text-[0.9rem] text-mute">
        Add screenshots of this clip&apos;s analytics and audience demographics (views, watch time, countries, age and gender), up to {MAX_SCREENSHOTS}. A screen recording
        scrolling through them works too.
      </p>

      {(kept.length > 0 || picked.length > 0) && (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {kept.map((f) => (
            <Thumb key={f.key} kind={f.kind} src={f.kind === "image" ? f.url : null} name={f.name} onRemove={working ? undefined : () => setKeep((k) => k.filter((x) => x !== f.key))} />
          ))}
          {picked.map((p) => (
            <Thumb key={p.id} kind={p.kind} src={p.preview} name={p.file.name} fresh onRemove={working ? undefined : () => unpick(p.id)} />
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          ref={shotsInput}
          type="file"
          accept={Object.keys(IMAGE_TYPES).join(",")}
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={videoInput}
          type="file"
          accept={Object.keys(VIDEO_TYPES).join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={working || images >= MAX_SCREENSHOTS}
          onClick={() => shotsInput.current?.click()}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40 disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" aria-hidden /> Add screenshots
          <span className="tabular-nums text-dim">
            {images}/{MAX_SCREENSHOTS}
          </span>
        </button>
        <button
          type="button"
          disabled={working || videos >= MAX_RECORDINGS}
          onClick={() => videoInput.current?.click()}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-line-2 px-4 text-[0.9rem] text-bone hover:border-bone/40 disabled:opacity-50"
        >
          <Video className="h-4 w-4" aria-hidden /> {videos ? "Recording added" : "Add a screen recording"}
        </button>
      </div>
      <p className="text-[0.8rem] text-dim">
        Screenshots: PNG, JPG or WebP, up to {megabytes(MAX_SCREENSHOT_BYTES)} each. Recording: MP4, MOV or WebM, up to {megabytes(MAX_RECORDING_BYTES)}.
      </p>

      <label className="block">
        <span className="text-[0.9rem] text-mute">Note for the team (optional)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} disabled={working} className="field mt-2" />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={send}
          disabled={working}
          className="inline-flex h-11 items-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-ember disabled:opacity-60"
        >
          {progress !== null ? `Uploading ${Math.round(progress * 100)}%` : busy ? "Sending…" : "Send analytics"}
        </button>
        {progress !== null && (
          <span className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
            <span className="block h-full rounded-full bg-signal transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        )}
      </div>
      <Result state={state} />
    </div>
  );
}

function Thumb({ kind, src, name, fresh = false, onRemove }: { kind: AnalyticsFileKind; src: string | null; name: string; fresh?: boolean; onRemove?: () => void }) {
  return (
    <li className="relative">
      <div className={`flex aspect-[9/16] items-center justify-center overflow-hidden rounded-lg border bg-ink ${fresh ? "border-signal/50" : "border-line"}`}>
        {kind === "image" && src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={name} className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 px-1 text-center text-[0.7rem] text-mute">
            <Video className="h-5 w-5" aria-hidden />
            <span className="line-clamp-2 break-all">{name || "Recording"}</span>
          </span>
        )}
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name || "file"}`}
          className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-line-2 bg-panel text-mute hover:text-bone"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
    </li>
  );
}

type Report = { status: "PENDING" | "APPROVED" | "REJECTED"; reviewNote: string | null; note: string | null; files: Existing[] } | null;

const STATE = {
  NONE: { text: "Analytics needed", tone: "text-flare", button: "Upload analytics" },
  PENDING: { text: "Analytics in review", tone: "text-mute", button: "Change files" },
  REJECTED: { text: "Analytics sent back", tone: "text-[#ff9a80]", button: "Upload again" },
  APPROVED: { text: "Analytics approved", tone: "text-go", button: null },
} as const;

/** Where one approved clip's analytics stand, with the uploader behind a button. */
export function ClipAnalytics({ submissionId, report }: { submissionId: string; report: Report }) {
  const s = STATE[report?.status ?? "NONE"];
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-line px-3.5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-[0.9rem] ${s.tone}`}>{s.text}</p>
        {s.button && !open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`inline-flex h-9 items-center rounded-full px-4 text-[0.875rem] font-medium transition-colors ${report ? "border border-line-2 text-bone hover:border-bone/40" : "bg-signal text-ink hover:bg-ember"}`}
          >
            {s.button}
          </button>
        )}
      </div>
      {report?.reviewNote && <p className="mt-1 text-[0.85rem] text-mute">{report.status === "REJECTED" ? "What's missing" : "Note from the team"}: {report.reviewNote}</p>}
      {open ? (
        <div className="mt-3">
          <AnalyticsUpload submissionId={submissionId} existing={report?.files ?? []} note={report?.note ?? null} onDone={() => setOpen(false)} />
          <button type="button" onClick={() => setOpen(false)} className="mt-2 text-[0.85rem] text-mute hover:text-bone">
            Cancel
          </button>
        </div>
      ) : (
        report && report.files.length > 0 && (
          <div className="mt-3">
            <AnalyticsFiles files={report.files} small />
          </div>
        )
      )}
    </div>
  );
}
