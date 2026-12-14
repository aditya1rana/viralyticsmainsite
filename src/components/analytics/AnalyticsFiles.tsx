import { megabytes } from "@/lib/clipAnalytics";

type File = { key: string; kind: "image" | "video"; name: string; size: number; url: string };

/** A clip's analytics uploads: screenshots as thumbnails that open full size, recordings as players. */
export function AnalyticsFiles({ files, small = false }: { files: File[]; small?: boolean }) {
  const images = files.filter((f) => f.kind === "image");
  const videos = files.filter((f) => f.kind === "video");
  return (
    <div className="space-y-3">
      {images.length > 0 && (
        <ul className={`grid gap-2 ${small ? "grid-cols-5 sm:grid-cols-6" : "grid-cols-3 sm:grid-cols-5"}`}>
          {images.map((f, i) => (
            <li key={f.key}>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg border border-line bg-ink hover:border-bone/40" title={f.name || `Screenshot ${i + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.name || `Screenshot ${i + 1}`} loading="lazy" className="aspect-[9/16] w-full object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {videos.map((f) => (
        <figure key={f.key}>
          <video src={f.url} controls preload="metadata" playsInline className={`w-full rounded-lg border border-line bg-ink ${small ? "max-h-56" : "max-h-[420px]"}`} />
          <figcaption className="mt-1 text-[0.8rem] text-dim">
            Screen recording{f.name ? `, ${f.name}` : ""}, {megabytes(f.size)}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
