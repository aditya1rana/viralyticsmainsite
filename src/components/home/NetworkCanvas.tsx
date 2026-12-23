"use client";

import { useEffect, useRef } from "react";

type Pulse = { clip: number; dot: number; t: number; speed: number; stage: 0 | 1 };

/**
 * One source video → a handful of clips → a field of 1,000 clipper nodes.
 * Pulses travel the paths and light up the nodes they reach. Everything that stands still is drawn once
 * and kept as a picture; a frame only adds the lit nodes and the pulses.
 * Pauses offscreen; renders a still frame for reduced motion.
 */
export function NetworkCanvas({ nodes = 1000, className = "" }: { nodes?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Lite mode (phones / slow devices): fewer nodes, 1x pixel ratio, ~30 fps.
    const lite = document.documentElement.classList.contains("lite");
    const count = lite ? Math.min(nodes, 420) : nodes;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let vertical = false;
    let dots: { x: number; y: number; heat: number }[] = [];
    let clips: { x: number; y: number }[] = [];
    let src = { x: 0, y: 0 };
    const still = document.createElement("canvas");
    const pulses: Pulse[] = [];
    const CLIPS = 7;

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vertical = w < 640;

      if (vertical) {
        src = { x: w / 2, y: h * 0.07 };
        clips = Array.from({ length: CLIPS }, (_, i) => ({ x: w * (0.1 + (0.8 * i) / (CLIPS - 1)), y: h * 0.24 }));
      } else {
        src = { x: w * 0.07, y: h / 2 };
        clips = Array.from({ length: CLIPS }, (_, i) => ({ x: w * 0.27, y: h * (0.14 + (0.72 * i) / (CLIPS - 1)) }));
      }

      // Phyllotaxis disc for an even, organic field.
      const cx = vertical ? w / 2 : w * 0.68;
      const cy = vertical ? h * 0.64 : h / 2;
      const rx = vertical ? w * 0.46 : w * 0.29;
      const ry = vertical ? h * 0.33 : h * 0.44;
      const golden = Math.PI * (3 - Math.sqrt(5));
      dots = Array.from({ length: count }, (_, i) => {
        const r = Math.sqrt((i + 0.5) / count);
        const a = i * golden;
        return { x: cx + Math.cos(a) * r * rx, y: cy + Math.sin(a) * r * ry, heat: 0 };
      });
      still.width = canvas.width;
      still.height = canvas.height;
      const s = still.getContext("2d");
      if (s) {
        s.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintStill(s);
      }
    };

    const ctrl = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      vertical ? { x: (a.x + b.x) / 2, y: a.y + (b.y - a.y) * 0.15 } : { x: a.x + (b.x - a.x) * 0.55, y: a.y };

    const quad = (a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({
      x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
      y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
    });

    const paintStill = (ctx: CanvasRenderingContext2D) => {
      // source → clips
      ctx.strokeStyle = "rgba(243,239,232,0.10)";
      ctx.lineWidth = 1;
      for (const c of clips) {
        const k = ctrl(src, c);
        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.quadraticCurveTo(k.x, k.y, c.x, c.y);
        ctx.stroke();
      }
      // nodes
      ctx.fillStyle = "rgba(243,239,232,0.42)";
      for (const d of dots) ctx.fillRect(d.x - 1, d.y - 1.7, 2, 3.4);
      // clippers as small person glyphs
      for (const c of clips) {
        const r = vertical ? 11 : 13;
        ctx.fillStyle = "#121212";
        ctx.strokeStyle = "rgba(255,90,31,0.85)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(255,90,31,0.9)";
        ctx.beginPath();
        ctx.arc(c.x, c.y - r * 0.28, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(c.x, c.y + r * 0.62, r * 0.52, Math.PI, 0);
        ctx.fill();
      }
      // source as a 16:9 master frame
      const sw = vertical ? 46 : 58;
      const sh = sw * 0.5625;
      ctx.fillStyle = "#ff5a1f";
      ctx.beginPath();
      ctx.roundRect(src.x - sw / 2, src.y - sh / 2, sw, sh, 5);
      ctx.fill();
      ctx.fillStyle = "#080808";
      ctx.beginPath();
      ctx.moveTo(src.x - 5, src.y - 7);
      ctx.lineTo(src.x + 8, src.y);
      ctx.lineTo(src.x - 5, src.y + 7);
      ctx.closePath();
      ctx.fill();
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, w, h);
      if (still.width && still.height) ctx.drawImage(still, 0, 0, w, h);
      for (const d of dots) {
        const heat = d.heat;
        if (heat <= 0.02) continue;
        ctx.fillStyle = `rgba(255,${Math.round(90 + 60 * (1 - heat))},31,${0.35 + heat * 0.65})`;
        const s = 1.6 + heat * 2.6;
        ctx.beginPath();
        ctx.roundRect(d.x - s, d.y - s * 1.7, s * 2, s * 3.4, 1);
        ctx.fill();
      }
    };

    const spawn = () => {
      pulses.push({
        clip: Math.floor(Math.random() * CLIPS),
        dot: Math.floor(Math.random() * dots.length),
        t: 0,
        speed: 0.012 + Math.random() * 0.014,
        stage: 0,
      });
    };

    let raf = 0;
    let running = false;
    let last = performance.now();
    let acc = 0;

    const frame = (now: number) => {
      if (lite && now - last < 32) {
        if (running) raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min((now - last) / 16.67, 3);
      last = now;
      acc += dt;
      while (acc > 0.4) {
        spawn();
        acc -= 0.4;
      }
      for (const d of dots) if (d.heat > 0) d.heat = Math.max(0, d.heat - 0.006 * dt);
      drawStatic();

      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += p.speed * dt * (p.stage === 0 ? 1.6 : 1);
        const a = p.stage === 0 ? src : clips[p.clip];
        const b = p.stage === 0 ? clips[p.clip] : dots[p.dot];
        const k = ctrl(a, b);
        const t = Math.min(p.t, 1);
        // short trail
        ctx.strokeStyle = "rgba(255,90,31,0.9)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let s = 0; s <= 6; s++) {
          const tt = Math.max(0, t - s * 0.025);
          const q = quad(a, k, b, tt);
          if (s === 0) ctx.moveTo(q.x, q.y);
          else ctx.lineTo(q.x, q.y);
        }
        ctx.stroke();
        const head = quad(a, k, b, t);
        ctx.fillStyle = "#ffc46b";
        ctx.beginPath();
        ctx.arc(head.x, head.y, 1.8, 0, Math.PI * 2);
        ctx.fill();

        if (p.t >= 1) {
          if (p.stage === 0) {
            p.stage = 1;
            p.t = 0;
          } else {
            dots[p.dot].heat = 1;
            pulses.splice(i, 1);
          }
        }
      }
      if (running) raf = requestAnimationFrame(frame);
    };

    layout();
    if (reduce) {
      for (let i = 0; i < 140; i++) dots[Math.floor(Math.random() * dots.length)].heat = Math.random();
      drawStatic();
    }

    const start = () => {
      if (running || reduce) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.05 });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      layout();
      if (!running) drawStatic();
    });
    ro.observe(canvas);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
    };
  }, [nodes]);

  return <canvas ref={ref} className={`block h-full w-full ${className}`} aria-hidden />;
}
