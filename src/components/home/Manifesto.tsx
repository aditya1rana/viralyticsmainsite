"use client";

import { useCallback, useRef } from "react";
import { useScrollProgress } from "@/components/ui/useScrollProgress";

const DIM = 0.14;

/** Statement that lights up word-by-word as it scrolls through the viewport. Under reduced motion it is simply lit. */
export function Manifesto({ text, accent = [] }: { text: string; accent?: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  // Written straight to the words, and only to the ones that change.
  const light = useCallback((p: number) => {
    const spans = ref.current?.children;
    if (!spans) return;
    for (let i = 0; i < spans.length; i++) {
      const lit = Math.min(1, Math.max(0, p * spans.length - i));
      const opacity = (DIM + (1 - DIM) * lit).toFixed(2);
      const style = (spans[i] as HTMLElement).style;
      if (style.opacity !== opacity) style.opacity = opacity;
    }
  }, []);
  useScrollProgress(ref, 0.85, 0.45, light);

  return (
    <p ref={ref} className="display text-balance text-[clamp(1.55rem,4.6vw,4rem)] leading-[1.02]">
      {words.map((w, i) => (
        <span key={i} style={{ opacity: DIM }} className={`motion-reduce:opacity-100! ${accent.includes(w) ? "text-signal" : ""}`}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}
