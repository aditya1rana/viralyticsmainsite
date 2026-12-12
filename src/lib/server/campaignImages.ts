import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { del, get, list, put } from "@vercel/blob";
import { UserError } from "./result";

// Campaign photos live in Vercel Blob, not in the bot's database: the Campaign table has no image
// column and the bot owns that schema. Each photo is stored at campaigns/<campaignId>/<time>.<ext>,
// so the campaign id in the path is the only link, and the newest file for an id wins.
//
// Pages read which campaign has which photo from one small file, campaigns/index.json, kept up to
// date when a photo is added or removed. Listing the store is an "advanced operation" (2,000 a month
// on the free plan) and pages used to list it on every cold start and build. The index is read
// through the Blob CDN instead: a CDN hit isn't billed as an operation at all, so pages can re-read
// it every couple of minutes, and a new photo shows within about two minutes of saving.

export const CAMPAIGN_IMAGES_TAG = "campaign-images";
const PREFIX = "campaigns/";
const INDEX = `${PREFIX}index.json`;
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

/** Campaign id to its newest photo URL, by listing the store. Only for rebuilding the index. */
async function listNewest(): Promise<Record<string, string>> {
  const newest = new Map<string, Stored>();
  for (const b of await storedFor(PREFIX)) {
    const id = b.pathname.slice(PREFIX.length).split("/")[0];
    if (!id || b.pathname === INDEX) continue;
    const seen = newest.get(id);
    if (!seen || b.uploadedAt > seen.uploadedAt) newest.set(id, b);
  }
  return Object.fromEntries([...newest].map(([id, b]) => [id, b.url]));
}

/** Saves the campaign-to-photo index. The CDN keeps a copy for a minute, Blob's shortest. */
async function saveIndex(images: Record<string, string>) {
  await put(INDEX, JSON.stringify(images), { access: "public", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
}

/** The saved index, or null when there is none yet. */
async function readIndex(): Promise<Record<string, string> | null> {
  const found = await get(INDEX, { access: "public" });
  if (!found || found.statusCode !== 200) return null;
  const data: unknown = JSON.parse(await new Response(found.stream).text());
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return Object.fromEntries(Object.entries(data).filter((e): e is [string, string] => typeof e[1] === "string"));
}

/** Campaign id to its photo URL, for every campaign that has one. Empty when no Blob store is connected. */
export async function campaignImages(): Promise<Record<string, string>> {
  "use cache";
  cacheTag(CAMPAIGN_IMAGES_TAG);
  // Short: the CDN may hand back the index from before an edit for up to a minute, and re-reading
  // it from the CDN costs nothing.
  cacheLife({ stale: 60, revalidate: 120, expire: 86_400 });
  if (!photosEnabled()) return {};
  try {
    const saved = await readIndex();
    if (saved) return saved;
    // First run after this change: build the index once from the store.
    const images = await listNewest();
    await saveIndex(images);
    return images;
  } catch (err) {
    // A storage outage or a used-up allowance shouldn't take campaign pages down; they fall back to the plain banner.
    console.warn("[campaign images]", err);
    return {};
  }
}

/** Records a campaign's photo (or its removal) in the index. */
async function updateIndex(campaignId: string, url: string | null) {
  const images = (await readIndex()) ?? (await listNewest());
  if (url) images[campaignId] = url;
  else delete images[campaignId];
  await saveIndex(images);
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
  await updateIndex(campaignId, saved.url);
  return saved.url;
}

/** Removes a campaign's photo. The campaign goes back to the plain banner. */
export async function removeCampaignImage(campaignId: string) {
  if (!photosEnabled()) return;
  const old = await storedFor(`${PREFIX}${campaignId}/`);
  if (old.length) await del(old.map((b) => b.url));
  await updateIndex(campaignId, null);
}
