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

// Shown in this order. With 5, 9, 13… clips the portfolio shows the first one large.
export const reels: Reel[] = [
  { id: "DfuKpqcAYNw", platform: "instagram", source: "https://www.instagram.com/reel/DfuKpqcAYNw/" },
  { id: "london-blackjack", platform: "tiktok", source: "Supplied file: Video-51134.mp4" },
  { id: "9l9sIzxbXtc", platform: "youtube", source: "https://youtube.com/shorts/9l9sIzxbXtc" },
  { id: "DfuMayRgJrH", platform: "instagram", source: "https://www.instagram.com/reel/DfuMayRgJrH/" },
  { id: "peanuts-new-car", platform: "youtube", source: "Supplied file: Peanuts buying a new car (#kclippeddat).mp4" },
  { id: "brenduh-duet", platform: "instagram", source: "Supplied file: #brenduh #clips #streamer #duet #shorts.mp4" },
];

/** `small` picks the 360p, 5-second phone encode; the full file is 540p, 6 seconds. */
export const reelSrc = (r: Reel, small = false) => ({
  video: `/reels/${r.id}${small ? "-sm" : ""}.mp4`,
  poster: `/reels/${r.id}.jpg`,
});
