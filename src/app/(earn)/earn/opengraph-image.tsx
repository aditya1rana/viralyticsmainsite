import { OG_SIZE, ogCard } from "@/lib/og/card";

export const alt = "Viralytics Earn — get paid for the views on your clips.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return ogCard({ lines: ["Post clips.", "Get paid."], sub: "Clip campaigns from Viralytics. You're paid for every 1,000 approved views on Reels, TikTok and Shorts." });
}
