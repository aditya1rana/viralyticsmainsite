import { PlatformIcon, type Platform } from "@/components/brand/PlatformIcon";

const palettes = [
  "linear-gradient(160deg,#3a1408 0%,#140806 55%,#0b0b0b 100%)",
  "linear-gradient(170deg,#1f1f1f 0%,#0e0e0e 100%)",
  "linear-gradient(150deg,#ff5a1f 0%,#a3260a 60%,#2a0b04 100%)",
  "linear-gradient(165deg,#2b211a 0%,#120f0c 100%)",
  "linear-gradient(155deg,#ffb36b 0%,#d2541c 55%,#3b1206 100%)",
  "linear-gradient(175deg,#191512 0%,#0a0909 100%)",
];

const hooks = [
  ["wait for", "the ending"],
  ["nobody talks", "about this"],
  ["this changed", "everything"],
  ["the real", "reason why"],
  ["watch this", "twice"],
  ["he actually", "said it"],
  ["3 things I", "wish I knew"],
  ["the moment", "it clicked"],
];

const platforms: Platform[] = ["instagram", "tiktok", "shorts"];

/**
 * A stylised vertical short — no real footage, no fake numbers.
 * Used by the hero tunnel and platform previews.
 */
export function ClipTile({ seed = 0, className = "", platform }: { seed?: number; className?: string; platform?: Platform }) {
  const bg = palettes[seed % palettes.length];
  const [a, b] = hooks[seed % hooks.length];
  const p = platform ?? platforms[seed % platforms.length];
  const subject = seed % 3;
  const light = seed % palettes.length === 2 || seed % palettes.length === 4;

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-[14px] border border-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ${className}`}
      style={{ background: bg }}
    >
      {/* subject silhouette */}
      <div className="absolute inset-x-0 bottom-[18%] top-[22%] flex items-end justify-center">
        {subject === 0 && (
          <svg viewBox="0 0 100 100" className="h-[78%] w-auto opacity-80" aria-hidden>
            <circle cx="50" cy="34" r="17" fill={light ? "rgba(20,8,4,0.45)" : "rgba(243,239,232,0.12)"} />
            <path d="M14 100c2-26 17-38 36-38s34 12 36 38Z" fill={light ? "rgba(20,8,4,0.45)" : "rgba(243,239,232,0.12)"} />
          </svg>
        )}
        {subject === 1 && (
          <div className="mb-[10%] flex h-[36%] w-[72%] items-end gap-[3%]" aria-hidden>
            {Array.from({ length: 12 }).map((_, i) => (
              <span
                key={i}
                className="wave-bar flex-1 rounded-full"
                style={{
                  height: `${30 + ((i * 37 + seed * 13) % 70)}%`,
                  animationDelay: `${(i % 6) * 0.11}s`,
                  background: light ? "rgba(20,8,4,0.5)" : "rgba(255,90,31,0.75)",
                }}
              />
            ))}
          </div>
        )}
        {subject === 2 && (
          <svg viewBox="0 0 100 100" className="h-[70%] w-auto opacity-80" aria-hidden>
            <circle cx="36" cy="36" r="13" fill={light ? "rgba(20,8,4,0.4)" : "rgba(243,239,232,0.1)"} />
            <path d="M8 100c1-22 12-34 28-34s27 12 28 34Z" fill={light ? "rgba(20,8,4,0.4)" : "rgba(243,239,232,0.1)"} />
            <circle cx="68" cy="40" r="12" fill={light ? "rgba(20,8,4,0.3)" : "rgba(243,239,232,0.07)"} />
            <path d="M42 100c1-20 11-30 26-30s25 10 26 30Z" fill={light ? "rgba(20,8,4,0.3)" : "rgba(243,239,232,0.07)"} />
          </svg>
        )}
      </div>

      {/* caption */}
      <div className="absolute inset-x-[8%] top-[46%] text-center" aria-hidden>
        <p className="display text-[0.8em] leading-[1] tracking-[-0.02em] text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.6)]">
          {a}
          <br />
          <span className={light ? "text-[#140804]" : "text-signal"}>{b}</span>
        </p>
      </div>

      {/* chrome */}
      <div className="absolute right-[7%] top-[5%] text-white/85" aria-hidden>
        <PlatformIcon name={p} className="h-[0.9em] w-[0.9em]" />
      </div>
      <div className="absolute inset-x-[7%] bottom-[7%] space-y-[0.35em]" aria-hidden>
        <div className="flex items-center gap-[0.4em]">
          <span className="h-[1.1em] w-[1.1em] rounded-full bg-white/25" />
          <span className="h-[0.35em] w-[40%] rounded-full bg-white/35" />
        </div>
        <span className="block h-[0.3em] w-[70%] rounded-full bg-white/20" />
        <span className="mt-[0.5em] block h-[2px] w-full overflow-hidden rounded-full bg-white/15">
          <span className="block h-full bg-white/70" style={{ width: `${25 + ((seed * 29) % 60)}%` }} />
        </span>
      </div>
    </div>
  );
}
