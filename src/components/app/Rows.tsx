import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { Avatar, PlatformGlyph } from "@/components/earn/bits";
import type { PlatformKey } from "@/lib/platforms";

/** A list of people on hairlines. Children are `PersonRow`s. */
export function Rows({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <ul data-dm className={`dm-list ${className}`}>
      {children}
    </ul>
  );
}

/** One person: picture, name with a quieter line under it, and a fact at the end. The whole row is the link. */
export function PersonRow({ href, src, name, sub, end, size = 36 }: { href: string; src: string | null; name: string; sub?: React.ReactNode; end?: React.ReactNode; size?: number }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link href={href} className="group flex min-h-14 items-center gap-3.5 py-2.5">
        <Avatar src={src} name={name} size={size} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-bone transition-colors group-hover:text-signal">{name}</span>
          {sub && <span className="block truncate text-[0.875rem] text-dim">{sub}</span>}
        </span>
        {end != null && <span className="shrink-0 text-right text-[0.9rem] tabular-nums text-mute">{end}</span>}
      </Link>
    </li>
  );
}

/** A plain link row that leads somewhere: words, an optional fact, an arrow. */
export function LinkRow({ href, children, end }: { href: string; children: React.ReactNode; end?: React.ReactNode }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link href={href} className="group flex min-h-14 items-center gap-3.5 py-2.5">
        <span className="min-w-0 flex-1 truncate text-bone transition-colors group-hover:text-signal">{children}</span>
        {end != null && <span className="shrink-0 text-right text-[0.9rem] tabular-nums text-mute">{end}</span>}
        <ChevronRight className="h-4 w-4 shrink-0 text-dim transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  );
}

/** A part of the page kept shut until it's wanted: its name on a hairline, with a plus that turns as it opens. */
export function Fold({ title, hint, children, open, className = "" }: { title: string; hint?: string; children: React.ReactNode; open?: boolean; className?: string }) {
  return (
    <details data-dm open={open} className={`fold drule group ${className}`}>
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="wide block text-[1.25rem] font-semibold leading-snug text-bone transition-colors group-hover:text-white">{title}</span>
          {hint && <span className="mt-0.5 block text-[0.9375rem] text-mute">{hint}</span>}
        </span>
        <Plus className="h-5 w-5 shrink-0 text-signal transition-transform duration-500 ease-[var(--ease-out-expo)] group-open:rotate-45" aria-hidden />
      </summary>
      <div className="pb-6 pt-1">{children}</div>
    </details>
  );
}

/** The person in a table row: picture, name, and a quieter line when there is one. */
export function Who({ href, src, name, sub, size = 32 }: { href: string; src: string | null; name: string; sub?: React.ReactNode; size?: number }) {
  return (
    <Link href={href} className="hit flex w-fit min-w-0 max-w-full items-center gap-3 text-bone transition-colors hover:text-signal">
      <Avatar src={src} name={name} size={size} />
      <span className="min-w-0">
        <span className="block truncate">{name}</span>
        {sub && <span className="block truncate text-[0.875rem] text-dim">{sub}</span>}
      </span>
    </Link>
  );
}

/** A social account: the platform's mark and the handle, opening the profile in a new tab. */
export function Handle({ href, platform, handle, children }: { href: string; platform: PlatformKey; handle: string; children?: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="hit inline-flex min-w-0 max-w-full items-center gap-2 text-bone transition-colors hover:text-signal">
      <PlatformGlyph platform={platform} className="h-4 w-4 shrink-0" />
      <span className="truncate">@{handle}</span>
      {children}
    </a>
  );
}

/** Names and values on hairlines. */
export function Facts({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <dl className={`text-[0.9375rem] ${className}`}>{children}</dl>;
}

export function Fact({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-6 border-b border-line py-3 last:border-b-0">
      <dt className="shrink-0 text-mute">{k}</dt>
      <dd className="min-w-0 break-words text-right text-bone">{children}</dd>
    </div>
  );
}

/** One moderation case: what happened, to whom when it isn't clear, why, and by whom. */
export function CaseRow({ n, action, target, reason, by, when, active }: { n: number; action: string; target?: { href: string; name: string }; reason: string | null; by: string; when: string; active?: boolean }) {
  return (
    <li className="grid gap-x-6 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:items-baseline">
      <span className="text-[0.9375rem] tabular-nums text-dim">#{n}</span>
      <div className="min-w-0">
        <p className="text-bone">
          {action.charAt(0) + action.slice(1).toLowerCase().replace(/_/g, " ")}
          {target && (
            <>
              {" "}
              <Link href={target.href} className="hit transition-colors hover:text-signal">
                {target.name}
              </Link>
            </>
          )}
          {active != null && <span className={`ml-2.5 text-[0.9rem] ${active ? "text-go" : "text-dim"}`}>{active ? "Live" : "Ended"}</span>}
        </p>
        <p className="mt-0.5 break-words text-[0.9375rem] text-mute">{reason ?? "No reason given"}</p>
      </div>
      <span className="text-[0.9rem] text-dim">
        by {by}, {when}
      </span>
    </li>
  );
}
