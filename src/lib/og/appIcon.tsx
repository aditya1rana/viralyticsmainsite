import { ImageResponse } from "next/og";

/** The mark on its dark tile; same mark as icon.svg (the orange chart on near-black). */
export function appIcon({ size, inset, radius }: { size: number; inset: number; radius: number }) {
  const mark = size * (1 - inset * 2);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0d0d0d", borderRadius: size * radius }}>
        <svg width={mark} height={mark * 0.78} viewBox="224 268 834 656" fill="#ff5a1f">
          <path d="M232 341H408L634 723L951 345L914 325L1050 275L1026 417L997 381L655 795C620 840 592 875 575 916Z" />
          <path d="M664 822L751 717V916H664Z" />
          <path d="M778 686L864 582V916H778Z" />
          <path d="M890 549L977 447V896Q977 916 957 916H890Z" />
        </svg>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
