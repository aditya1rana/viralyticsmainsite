import { OG_SIZE, ogCard } from "@/lib/og/card";

export const alt = "Viralytics — Your content. Everywhere.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return ogCard({ lines: ["Your content.", "Everywhere."], sub: "Short-form clipping & distribution through 1,000+ clippers on Reels, TikTok and Shorts." });
}
