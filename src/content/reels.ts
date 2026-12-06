/**
 * Real clips published by Viralytics clippers, self-hosted so they can autoplay
 * cleanly (muted, looping, no platform chrome, not clickable).
 *
 * To add one: put `<id>.mp4` (540x960, ~6s, H.264, no audio), `<id>-sm.mp4` (360x640, ~5s)
 * and `<id>.jpg` (poster) in public/reels/, then add an entry below. Browsers cache these files for a
 * year (next.config.ts), so never replace a file in place: give a changed clip a new name. `source` is kept for your records only;
 * it is never rendered or linked on the site.
 */
export type Reel = {
  id: string;
  /** Platform the clip was originally published on. */
  platform: "instagram" | "youtube" | "tiktok";
  source: string;
};

// Order matters: the two snowy-car clips (DfuKpqcAYNw, 4nQOEEihsno) sit four apart so they never play back to back.
export const reels: Reel[] = [
  { id: "DfuKpqcAYNw", platform: "instagram", source: "https://www.instagram.com/reel/DfuKpqcAYNw/" },
  { id: "DdIJ6MSoIkF", platform: "instagram", source: "https://www.instagram.com/reel/DdIJ6MSoIkF/" },
  { id: "9l9sIzxbXtc", platform: "youtube", source: "https://youtube.com/shorts/9l9sIzxbXtc" },
  { id: "DfsYfRcT119", platform: "instagram", source: "https://www.instagram.com/p/DfsYfRcT119/" },
  { id: "4nQOEEihsno", platform: "youtube", source: "https://youtube.com/shorts/4nQOEEihsno" },
  { id: "DfuMayRgJrH", platform: "instagram", source: "https://www.instagram.com/reel/DfuMayRgJrH/" },
  { id: "fM1OMxITAMo", platform: "youtube", source: "https://youtube.com/shorts/fM1OMxITAMo" },
  { id: "gNOmRSvGd3c", platform: "youtube", source: "https://youtube.com/shorts/gNOmRSvGd3c" },
];

/** `small` picks the 360p, 5-second phone encode; the full file is 540p, 6 seconds. */
export const reelSrc = (r: Reel, small = false) => ({
  video: `/reels/${r.id}${small ? "-sm" : ""}.mp4`,
  poster: `/reels/${r.id}.jpg`,
});
