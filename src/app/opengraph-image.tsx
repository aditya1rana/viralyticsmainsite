import { ImageResponse } from "next/og";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/components/brand/Logo";

export const alt = "Viralytics — Your content. Everywhere.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const tiles = [
    { x: 760, y: 70, r: -8, c: "#ff5a1f" },
    { x: 905, y: 120, r: 4, c: "#1c1c1c" },
    { x: 1035, y: 60, r: 10, c: "#3a1408" },
    { x: 830, y: 330, r: 6, c: "#2b211a" },
    { x: 980, y: 350, r: -6, c: "#ffb36b" },
  ];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#080808",
          position: "relative",
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 700,
            top: 120,
            width: 600,
            height: 420,
            borderRadius: 999,
            background: "rgba(255,90,31,0.28)",
            filter: "blur(90px)",
          }}
        />
        {tiles.map((t, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: t.x,
              top: t.y,
              width: 130,
              height: 231,
              borderRadius: 16,
              background: t.c,
              border: "2px solid rgba(255,255,255,0.12)",
              transform: `rotate(${t.r}deg)`,
              display: "flex",
            }}
          />
        ))}
        <div style={{ display: "flex", flexDirection: "column", padding: "64px 72px", width: 760 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="64" height="50" viewBox={LOGO_VIEWBOX} fill="#ff5a1f">
              {LOGO_PATHS.map((d) => (
                <path key={d} d={d} />
              ))}
            </svg>
            <div style={{ color: "#f3efe8", fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>VIRALYTICS</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 90, color: "#f3efe8", fontSize: 104, fontWeight: 900, lineHeight: 0.92, letterSpacing: -5 }}>
            <span>Your content.</span>
            <span style={{ color: "#ff5a1f" }}>Everywhere.</span>
          </div>
          <div style={{ marginTop: 40, color: "#a19a90", fontSize: 28, lineHeight: 1.35, display: "flex" }}>
            Short-form clipping &amp; distribution through 1,000+ clippers on Reels, TikTok and Shorts.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
