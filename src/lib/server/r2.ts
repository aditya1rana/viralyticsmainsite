import "server-only";
import { AwsClient } from "aws4fetch";
import { SystemError } from "./result";

/**
 * Cloudflare R2 through its S3 API. Files stay private: the browser uploads with a short-lived signed
 * PUT link and staff view them through short-lived signed GET links, never a public URL.
 */
let client: AwsClient | null = null;

function config() {
  const { R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ENDPOINT || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) {
    throw new SystemError("Cloudflare R2 isn't set up: add R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET in Vercel.");
  }
  client ??= new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" });
  return { client, base: `${R2_ENDPOINT.replace(/\/+$/, "")}/${R2_BUCKET}` };
}

const objectUrl = (base: string, key: string) => `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;

async function signed(method: "GET" | "PUT", key: string, seconds: number, headers?: Record<string, string>) {
  const { client, base } = config();
  const url = new URL(objectUrl(base, key));
  url.searchParams.set("X-Amz-Expires", String(seconds));
  // allHeaders signs Content-Type too, so an upload link only takes the file type it was made for.
  const req = await client.sign(url.toString(), { method, headers, aws: { signQuery: true, allHeaders: true } });
  return req.url;
}

/** A link the browser can PUT one file to for 15 minutes. It must send the same Content-Type. */
export const uploadUrl = (key: string, contentType: string) => signed("PUT", key, 900, { "content-type": contentType });

/** A link to view a private file for an hour. */
export const viewUrl = (key: string) => signed("GET", key, 3600);

/** The stored size and type of a file, or null when nothing was uploaded under that key. */
export async function headObject(key: string): Promise<{ size: number; type: string } | null> {
  const { client, base } = config();
  const res = await client.fetch(objectUrl(base, key), { method: "HEAD" });
  if (res.status === 404) return null;
  if (!res.ok) throw new SystemError(`R2 couldn't check an upload (${res.status}).`);
  return { size: Number(res.headers.get("content-length") ?? 0), type: res.headers.get("content-type") ?? "" };
}

/** Deletes files. Missing ones are fine; a failure is logged, never shown, since the row is what counts. */
export async function deleteObjects(keys: string[]) {
  if (!keys.length) return;
  const { client, base } = config();
  const results = await Promise.allSettled(keys.map((k) => client.fetch(objectUrl(base, k), { method: "DELETE" })));
  const failed = results.filter((r) => r.status === "rejected" || (!r.value.ok && r.value.status !== 404)).length;
  if (failed) console.warn(`[r2] ${failed} of ${keys.length} files weren't deleted`);
}
