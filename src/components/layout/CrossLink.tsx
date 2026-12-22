import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { SIDES, type Side } from "./sides";

/** A link to the other side of the site: same swipe as the header's switch. */
export function CrossLink({ to, children, className = "" }: { to: Side; children: ReactNode; className?: string }) {
  return (
    <Link href={SIDES[to].href} transitionTypes={[SIDES[to].swipe]} className={`group inline-flex items-center gap-2 ${className}`}>
      <span className="link-u">{children}</span>
      <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:rotate-45" />
    </Link>
  );
}
