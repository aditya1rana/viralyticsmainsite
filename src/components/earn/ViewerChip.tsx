import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getViewer } from "@/lib/server/auth";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { Avatar } from "./bits";

const SIZES = { md: "h-11 px-4.5 text-[0.9375rem]", lg: "h-13 px-6 text-base" } as const;

const BUTTON = "inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-medium transition-[background,transform] duration-300 active:scale-[0.98]";

/** Opens the sign-in page, where clippers pick Discord or Google. */
export function SignInButton({ next = "/app", label = "Sign in", size = "md", className = "" }: { next?: string; label?: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <Link href={`/login?next=${encodeURIComponent(next)}`} data-magnetic className={`${BUTTON} bg-signal text-ink hover:bg-ember ${SIZES[size]} ${className}`}>
      {label}
    </Link>
  );
}

/** Straight into Discord sign-in. */
export function DiscordSignIn({ next = "/app", label = "Continue with Discord", size = "md" }: { next?: string; label?: string; size?: keyof typeof SIZES }) {
  return (
    <a href={`/api/auth/discord?next=${encodeURIComponent(next)}`} className={`${BUTTON} bg-bone text-ink hover:bg-white ${SIZES[size]}`}>
      <PlatformIcon name="discord" className="h-[18px] w-[18px] text-[#5865f2]" />
      {label}
    </a>
  );
}

/** Straight into Google sign-in, for clippers without Discord. */
export function GoogleSignIn({ next = "/app", label = "Continue with Google", size = "md" }: { next?: string; label?: string; size?: keyof typeof SIZES }) {
  return (
    <a href={`/api/auth/google?next=${encodeURIComponent(next)}`} className={`${BUTTON} border border-line-2 text-bone hover:border-bone/40 ${SIZES[size]}`}>
      <svg viewBox="0 0 48 48" className="h-[18px] w-[18px]" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {label}
    </a>
  );
}

function DashboardButton({ size = "md" }: { size?: keyof typeof SIZES }) {
  return (
    <Link
      href="/app"
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-signal font-medium text-ink transition-[background,transform] duration-300 hover:bg-ember active:scale-[0.98] ${SIZES[size]}`}
    >
      Go to dashboard
      <ArrowUpRight className="h-[18px] w-[18px]" aria-hidden />
    </Link>
  );
}

/** The page's main call to action: the dashboard for someone signed in, sign-in for everyone else. */
export async function AuthCta({ size = "md", label = "Get started" }: { size?: keyof typeof SIZES; label?: string }) {
  const viewer = await getViewer();
  return viewer ? <DashboardButton size={size} /> : <SignInButton size={size} label={label} />;
}

/** Same footprint as the button, so the page doesn't shift while the sign-in check runs. */
export function AuthCtaFallback({ size = "md" }: { size?: keyof typeof SIZES }) {
  return <span aria-hidden className={`inline-block w-52 rounded-full bg-bone/10 ${SIZES[size]}`} />;
}

/** Header slot: the signed-in clipper's avatar and a dashboard link, or the sign-in button. */
export async function ViewerChip() {
  const viewer = await getViewer();
  // On the narrowest phones the switch needs the room; signing in is the hero's button and in the menu.
  if (!viewer) return <SignInButton label="Sign in" className="max-[379px]:hidden" />;
  return (
    <Link
      href="/app"
      aria-label="Go to dashboard"
      className="inline-flex h-11 shrink-0 items-center gap-2.5 rounded-full p-1.5 text-[0.9375rem] text-bone transition-colors hover:bg-bone/15 sm:bg-bone/[0.08] sm:pr-4"
    >
      <Avatar src={viewer.avatarUrl} name={viewer.name} size={32} />
      <span className="hidden whitespace-nowrap sm:inline">Go to dashboard</span>
    </Link>
  );
}

export function ViewerChipFallback() {
  return <span className="inline-block h-11 w-[5.4rem] rounded-full bg-bone/[0.08] max-[379px]:hidden" aria-hidden />;
}
