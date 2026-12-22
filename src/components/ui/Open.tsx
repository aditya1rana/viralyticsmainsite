import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

/*
 * Open layout parts: the site's replacement for bordered cards. Content sits on the page itself, separated by
 * hairline rules, and anything linked answers the pointer (a rule or a fill draws in, the arrow moves).
 */

const isExternal = (href: string) => /^https?:\/\//.test(href) || href.startsWith("mailto:");

function Anchor({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (isExternal(href)) {
    return (
      <a href={href} className={className} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** A text link with an arrow: the underline draws in and the arrow steps forward on hover. */
export function ArrowLink({
  href,
  children,
  tone = "bone",
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: "bone" | "mute";
  className?: string;
}) {
  const ext = isExternal(href);
  const Icon = ext ? ArrowUpRight : ArrowRight;
  return (
    <Anchor
      href={href}
      className={`group inline-flex min-h-11 items-center gap-2 font-medium transition-colors sm:min-h-8 ${
        tone === "bone" ? "text-bone hover:text-ember" : "text-mute hover:text-bone"
      } ${className}`}
    >
      <span className="link-u">{children}</span>
      <Icon
        aria-hidden
        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[var(--ease-out-expo)] ${
          ext ? "group-hover:rotate-45" : "group-hover:translate-x-1"
        }`}
      />
    </Anchor>
  );
}

/**
 * A full-width row on a hairline. Linked rows fill from the left on hover and their arrow turns;
 * use inside a list with a top rule (`border-t border-line`).
 */
export function RowLink({
  href,
  children,
  aside,
  className = "",
}: {
  href: string;
  children: ReactNode;
  /** Shown before the arrow on the right (a number, a date, a status). */
  aside?: ReactNode;
  className?: string;
}) {
  const ext = isExternal(href);
  return (
    <Anchor href={href} className={`group relative isolate flex items-center gap-6 border-b border-line py-5 sm:py-6 ${className}`}>
      <span
        aria-hidden
        className="absolute inset-y-0 -left-4 -right-4 -z-10 origin-left scale-x-0 rounded-xl bg-panel transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 sm:-left-5 sm:-right-5"
      />
      <span className="min-w-0 flex-1 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1.5">{children}</span>
      {aside && <span className="shrink-0 text-dim">{aside}</span>}
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-dim transition-all duration-300 group-hover:bg-signal group-hover:text-ink">
        {ext ? (
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
        ) : (
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        )}
      </span>
    </Anchor>
  );
}

/**
 * A column that opens with a hairline rule instead of sitting in a box. Linked columns draw the rule
 * in orange on hover and lift their heading slightly.
 */
export function RuleItem({
  href,
  children,
  className = "",
  as: Tag = "div",
}: {
  href?: string;
  children: ReactNode;
  className?: string;
  as?: "div" | "li";
}) {
  const body = (
    <>
      <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line-2" />
      {href && (
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-signal transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100"
        />
      )}
      {children}
    </>
  );
  if (href) {
    return (
      <Tag className={className}>
        <Anchor href={href} className="group relative block h-full pt-7">
          {body}
        </Anchor>
      </Tag>
    );
  }
  return <Tag className={`relative pt-7 ${className}`}>{body}</Tag>;
}

/** A side note set off by an orange rule on its left, in place of a dashed box. */
export function Note({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`border-l-2 border-signal pl-5 text-pretty leading-relaxed text-mute ${className}`}>{children}</div>;
}
