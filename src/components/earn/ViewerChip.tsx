import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getViewer } from "@/lib/server/auth";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { Avatar } from "./bits";

const SIZES = { md: "h-11 px-4.5 text-[0.9375rem]", lg: "h-13 px-6 text-base" } as const;

export function SignInButton({ next = "/app", label = "Sign in with Discord", size = "md" }: { next?: string; label?: string; size?: keyof typeof SIZES }) {
  return (
    <a
      href={`/api/auth/discord?next=${encodeURIComponent(next)}`}
      className={`inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-bone font-medium text-ink transition-[background,transform] duration-300 hover:bg-white active:scale-[0.98] ${SIZES[size]}`}
    >
      <PlatformIcon name="discord" className="h-[18px] w-[18px] text-[#5865f2]" />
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

/** The page's main call to action: the dashboard for someone signed in, Discord sign-in for everyone else. */
export async function AuthCta({ size = "md", label = "Start with Discord" }: { size?: keyof typeof SIZES; label?: string }) {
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
  if (!viewer) return <SignInButton label="Sign in" />;
  return (
    <Link
      href="/app"
      className="inline-flex h-11 items-center gap-2.5 rounded-full border border-line-2 pl-1.5 pr-4 text-[0.9375rem] text-bone transition-colors hover:border-bone/40"
    >
      <Avatar src={viewer.avatarUrl} name={viewer.name} size={32} />
      <span className="hidden whitespace-nowrap sm:inline">Go to dashboard</span>
    </Link>
  );
}

export function ViewerChipFallback() {
  return <span className="inline-block h-11 w-28 rounded-full border border-line" aria-hidden />;
}
