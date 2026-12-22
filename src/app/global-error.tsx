"use client";

/** The last resort, when the root layout itself fails. It has no stylesheet or fonts, so it carries its own look. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#080808", color: "#f3efe8", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24, boxSizing: "border-box" }}>
        <title>Something went wrong · Viralytics</title>
        <div>
          <h1 style={{ fontSize: "clamp(2.2rem, 9vw, 4.5rem)", lineHeight: 0.95, letterSpacing: "-0.04em", margin: 0 }}>
            That take <span style={{ color: "#ff5a1f" }}>didn&apos;t land.</span>
          </h1>
          <p style={{ color: "#a19a90", fontSize: 18, margin: "24px 0 32px" }}>Something went wrong on our side. Trying again usually fixes it.</p>
          <button type="button" onClick={() => retry()} style={{ height: 52, padding: "0 28px", border: 0, borderRadius: 999, background: "#ff5a1f", color: "#080808", fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
