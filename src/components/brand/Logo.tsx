import Link from "next/link";

/** Official Viralytics mark (V + rising arrow + bars), traced to vector. */
export const LOGO_PATHS = [
  "M232 341H408L634 723L951 345L914 325L1050 275L1026 417L997 381L655 795C620 840 592 875 575 916Z",
  "M664 822L751 717V916H664Z",
  "M778 686L864 582V916H778Z",
  "M890 549L977 447V896Q977 916 957 916H890Z",
];
export const LOGO_VIEWBOX = "224 268 834 656";

export function LogoMark({
  className = "h-7 w-auto",
  color = "#ff5a1f",
  title,
}: {
  className?: string;
  color?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox={LOGO_VIEWBOX}
      className={className}
      fill={color}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {LOGO_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="Viralytics home" className={`group inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-[26px] w-auto transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5" />
      <span className="display text-[1.12rem] tracking-[-0.02em] text-bone">VIRALYTICS</span>
    </Link>
  );
}
