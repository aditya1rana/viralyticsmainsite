"use client";

import { useEffect } from "react";

/**
 * The site's pointer feedback:
 * - every press or tap leaves a small ripple where it landed (all devices). A finger leaves it when it lifts:
 *   touching the screen to scroll isn't a tap, and drawing one then made every swipe start with a stutter;
 * - with a mouse, elements marked `data-magnetic` lean a few pixels toward the cursor.
 * The cursor itself is left alone. Nothing moves under reduced motion.
 */
export function Pointer() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ripple = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const r = document.createElement("span");
      r.className = "tap-ripple";
      r.setAttribute("aria-hidden", "true");
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      document.body.appendChild(r);
      r.addEventListener("animationend", () => r.remove(), { once: true });
    };
    let from = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY };
      if (e.pointerType === "mouse") ripple(e);
    };
    // Browsers cancel a touch that turns into a scroll, and one that wandered isn't a tap either.
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 10) ripple(e);
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    const stop = () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };

    if (!window.matchMedia("(pointer: fine)").matches) return stop;

    let magnet: HTMLElement | null = null;
    const release = () => {
      if (magnet) magnet.style.translate = "";
      magnet = null;
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const next = ((e.target as Element | null)?.closest("[data-magnetic]") as HTMLElement | null) ?? null;
      if (next !== magnet) {
        release();
        magnet = next;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!magnet || e.pointerType !== "mouse") return;
      const r = magnet.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.2;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
      magnet.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    };

    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);

    return () => {
      release();
      stop();
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", release);
      window.removeEventListener("blur", release);
    };
  }, []);

  return null;
}
