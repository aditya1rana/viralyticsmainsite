import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { del, list, put } from "@vercel/blob";
import { UserError } from "./result";

// Campaign photos live in Vercel Blob, not in the bot's database: the Campaign table has no image
// column and the bot owns that schema. Each photo is stored at campaigns/<campaignId>/<time>.<ext>,
// so the campaign id in the path is the only link, and the newest file for an id wins.

export const CAMPAIGN_IMAGES_TAG = "campaign-images";
const PREFIX = "campaigns/";
export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

/** Photo uploads work only once a Blob store is connected (it sets BLOB_READ_WRITE_TOKEN). */
export const photosEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

type Stored = { url: string; pathname: string; uploadedAt: Date };

async function storedFor(prefix: string): Promise<Stored[]> {
  const out: Stored[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs.map((b) => ({ url: b.url, pathname: b.pathname, uploadedAt: new Date(b.uploadedAt) })));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

/** Campaign id to its photo URL, for every campaign that has one. Empty when no Blob store is connected. */
export async function campaignImages(): Promise<Record<string, string>> {
  "use cache";
  cacheTag(CAMPAIGN_IMAGES_TAG);
  cacheLife("hours");
  if (!photosEnabled()) return {};
  try {
    const newest = new Map<string, Stored>();
    for (const b of await storedFor(PREFIX)) {
      const id = b.pathname.slice(PREFIX.length).split("/")[0];
      if (!id) continue;
      const seen = newest.get(id);
      if (!seen || b.uploadedAt > seen.uploadedAt) newest.set(id, b);
    }
    return Object.fromEntries([...newest].map(([id, b]) => [id, b.url]));
  } catch (err) {
    // A storage outage shouldn't take campaign pages down; they fall back to the plain banner.
    console.warn("[campaign images]", err);
    return {};
  }
}

/** Stores a new photo for a campaign and removes the ones it replaces. */
export async function setCampaignImage(campaignId: string, file: File) {
  if (!photosEnabled()) throw new UserError("Photo uploads aren't set up yet. Connect a Vercel Blob store to this project first.");
  const ext = TYPES[file.type];
  if (!ext) throw new UserError("Use a JPG, PNG, WebP or AVIF image.");
  if (file.size === 0) throw new UserError("That file is empty.");
  if (file.size > PHOTO_MAX_BYTES) throw new UserError("That image is over 4 MB. Use a smaller one.");
  const folder = `${PREFIX}${campaignId}/`;
  const old = await storedFor(folder);
  const saved = await put(`${folder}${Date.now()}.${ext}`, file, { access: "public", contentType: file.type, addRandomSuffix: true }).catch((err: unknown) => {
    // Photos are shown straight from Blob URLs, so the store must be public; a private store refuses public files.
    if (err instanceof Error && /private store/i.test(err.message)) {
      throw new UserError("The Blob store connected to this site is private, so it can't hold campaign photos. In Vercel, create a Blob store with public access and connect it instead.");
    }
    throw err;
  });
  if (old.length) await del(old.map((b) => b.url)).catch((err) => console.warn("[campaign images] cleanup", err));
  return saved.url;
}

/** Removes a campaign's photo. The campaign goes back to the plain banner. */
export async function removeCampaignImage(campaignId: string) {
  if (!photosEnabled()) return;
  const old = await storedFor(`${PREFIX}${campaignId}/`);
  if (old.length) await del(old.map((b) => b.url));
}
