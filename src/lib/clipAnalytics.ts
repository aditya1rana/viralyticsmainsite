/**
 * Rules for clip analytics uploads, shared by the upload form and the server that enforces them.
 * Screenshots cover a clip's analytics and audience demographics; a screen recording is optional.
 */

/** The status picker's extra option: saved as paused with analytics required (the bot has no such status). */
export const COLLECTING_ANALYTICS = "ANALYTICS";

export const MAX_SCREENSHOTS = 10;
export const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;
export const MAX_RECORDINGS = 1;
export const MAX_RECORDING_BYTES = 200 * 1024 * 1024;

export const IMAGE_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

export type AnalyticsFileKind = "image" | "video";
export type AnalyticsFile = { key: string; kind: AnalyticsFileKind; type: string; size: number; name: string };

export const fileKind = (type: string): AnalyticsFileKind | null => (type in IMAGE_TYPES ? "image" : type in VIDEO_TYPES ? "video" : null);

export const megabytes = (bytes: number) => `${Math.round(bytes / (1024 * 1024))} MB`;

/**
 * Whether an approved clip pays out, so it needs analytics: at or over the campaign's minimum views
 * per clip. Below the minimum a clip earns nothing, so it isn't asked for and doesn't hold up payouts.
 */
export const paysOut = (views: number, minViewsPerVideo: number | null | undefined) => views >= (minViewsPerVideo ?? 0);
