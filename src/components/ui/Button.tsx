import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { SideLink } from "@/components/layout/SideLink";
import { SIDES, type Side } from "@/components/layout/sides";

type Variant = "primary" | "ghost" | "light";

const base =
  "group relative inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em] transition-[background,color,border-color,transform,translate] duration-300 ease-[var(--ease-out-expo)] active:scale-[0.96] whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary: "bg-signal text-ink hover:bg-ember",
  ghost: "border border-line-2 bg-ink/60 text-bone backdrop-blur hover:border-bone/40 hover:bg-panel",
  light: "bg-bone text-ink hover:bg-white",
};

const sizes = {
  md: "h-11 pl-5 pr-4 text-[0.9375rem]",
  lg: "h-13 pl-6 pr-5 text-base",
};

export function Button({
  href: page,
  to,
  children,
  variant = "primary",
  size = "md",
  arrow = true,
  className = "",
}: {
  children: ReactNode;
  variant?: Variant;
  size?: keyof typeof sizes;
  arrow?: boolean;
  className?: string;
} & (
  | { href: string; to?: undefined }
  /** To the other side of the site. */
  | { to: Side; href?: undefined }
)) {
  const href = to ? SIDES[to].href : page;
  const external = /^https?:\/\//.test(href) || href.startsWith("mailto:");
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${className}`;
  const inner = (
    <>
      <span>{children}</span>
      {arrow && (
        <span
          aria-hidden
          className={`grid h-6 w-6 place-items-center rounded-full transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:rotate-45 ${
            variant === "ghost" ? "bg-bone/10" : "bg-ink/10"
          }`}
        >
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
      )}
    </>
  );

  if (external) {
    return (
      <a href={href} className={cls} data-magnetic target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">
        {inner}
      </a>
    );
  }
  return to ? (
    <SideLink to={to} className={cls} data-magnetic>
      {inner}
    </SideLink>
  ) : (
    <Link href={href} className={cls} data-magnetic>
      {inner}
    </Link>
  );
}
