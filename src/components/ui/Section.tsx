import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { GrowLine } from "./GrowLine";

/** Section eyebrow: a short orange rule, an optional index and a plain label. */
export function Eyebrow({ tc, children, className = "" }: { tc?: string; children: ReactNode; className?: string }) {
  const index = tc?.match(/(\d+)$/)?.[1];
  return (
    <div className={`eyebrow flex items-center gap-3 text-mute ${className}`}>
      <GrowLine />
      {index && <span className="tabular-nums text-bone">{index.padStart(2, "0")}</span>}
      <span>{children}</span>
    </div>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10 ${className}`}>{children}</div>;
}

export function SectionHeading({
  tc,
  eyebrow,
  title,
  intro,
  align = "left",
  className = "",
}: {
  tc?: string;
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  align?: "left" | "split";
  className?: string;
}) {
  if (align === "split") {
    return (
      <div className={`grid gap-8 lg:grid-cols-12 lg:items-end ${className}`}>
        <Reveal className="lg:col-span-7">
          <Eyebrow tc={tc}>{eyebrow}</Eyebrow>
          <h2 className="display text-balance mt-6 text-[clamp(2.2rem,5vw,4.2rem)]">{title}</h2>
        </Reveal>
        {intro && (
          <Reveal delay={0.1} className="lg:col-span-5 lg:pb-2">
            <p className="text-pretty text-lg leading-relaxed text-mute">{intro}</p>
          </Reveal>
        )}
      </div>
    );
  }
  return (
    <Reveal className={`max-w-3xl ${className}`}>
      <Eyebrow tc={tc}>{eyebrow}</Eyebrow>
      <h2 className="display text-balance mt-6 text-[clamp(2.2rem,5vw,4.2rem)]">{title}</h2>
      {intro && <p className="text-pretty mt-6 max-w-2xl text-lg leading-relaxed text-mute">{intro}</p>}
    </Reveal>
  );
}
