"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { campaignPhotoAction } from "@/app/actions/admin";
import { CampaignArt } from "@/components/campaign/Art";
import { Result, Submit } from "@/components/app/ui";

const LONG_SIDE = 1600;
const MAX_BYTES = 4 * 1024 * 1024;

/** Shrinks big photos to 1600px on the long side as WebP, so uploads stay small. Falls back to the original. */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 900 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.86));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

export function CampaignPhotoForm({ id, name, imageUrl, enabled }: { id: string; name: string; imageUrl: string | null; enabled: boolean }) {
  const [state, action, pending] = useActionState(campaignPhotoAction, null);
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Once the preview that was sent is saved (or removed), the page refresh brings the stored photo.
  const done = Boolean(state?.ok) && !pending && sent === preview;
  const shown = done ? imageUrl : (preview ?? imageUrl);
  useEffect(() => {
    if (state?.ok && input.current) input.current.value = "";
  }, [state]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const original = e.target.files?.[0];
    if (!original) return setPreview(null);
    if (!original.type.startsWith("image/")) {
      e.target.value = "";
      return setError("Choose an image file.");
    }
    const file = await shrink(original);
    if (file.size > MAX_BYTES) {
      e.target.value = "";
      return setError("That image is over 4 MB even after resizing. Use a smaller one.");
    }
    if (file !== original) {
      const dt = new DataTransfer();
      dt.items.add(file);
      e.target.files = dt.files;
    }
    setPreview(URL.createObjectURL(file));
  }

  // Sent by hand rather than through <form action>, so React doesn't clear the chosen file when a save
  // fails (a retry would then send nothing) and the page doesn't jump while it re-renders.
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    setSent(preview);
    startTransition(() => action(data));
  }

  return (
    <section data-dm className="drule mb-12 pt-6">
      <div className="grid gap-x-14 gap-y-6 lg:grid-cols-12 lg:items-center">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] lg:col-span-4">
          <CampaignArt name={name} imageUrl={shown} sizes="(min-width: 1024px) 420px, 100vw" />
        </div>
        <div className="lg:col-span-8">
          <h2 className="wide text-[1.25rem] font-semibold leading-snug text-bone">Campaign photo</h2>
          <p className="mt-1 max-w-prose text-[0.9375rem] text-mute">
            Shown on the campaign cards and at the top of the campaign page, so clippers can tell campaigns apart. Use a landscape image with the subject in the middle. JPG, PNG, WebP or AVIF.
          </p>
          {!enabled ? (
            <p className="mt-4 max-w-prose border-l-2 border-line-2 pl-4 text-[0.9375rem] text-mute">
              Photo uploads need a Vercel Blob store with public access. In Vercel, open this project, then Storage, create a public Blob store and connect it. That adds BLOB_READ_WRITE_TOKEN.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-4">
              <input type="hidden" name="id" value={id} />
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone transition-colors hover:border-bone/40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-signal">
                  <ImagePlus className="h-4 w-4" aria-hidden />
                  {imageUrl || (preview && !done) ? "Choose another" : "Choose a photo"}
                  <input ref={input} type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/avif" onChange={pick} className="sr-only" />
                </label>
                <Submit pendingText="Saving" pending={pending} disabled={!preview || done}>
                  Save photo
                </Submit>
                {imageUrl && (
                  <Submit variant="danger" name="remove" value="1" pendingText="Removing" pending={pending}>
                    Remove
                  </Submit>
                )}
              </div>
              {error && (
                <p role="alert" className="mt-3 text-[0.9375rem] text-[#ff9a80]">
                  {error}
                </p>
              )}
              <Result state={state} />
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
