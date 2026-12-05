import Link from "next/link";
import { getViewer } from "@/lib/server/auth";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { Avatar } from "./bits";

export function SignInButton({ next = "/app", label = "Sign in with Discord", size = "md" }: { next?: string; label?: string; size?: "md" | "lg" }) {
  return (
    <a
      href={`/api/auth/discord?next=${encodeURIComponent(next)}`}
      className={`inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-bone font-medium text-ink transition-[background,transform] duration-300 hover:bg-white active:scale-[0.98] ${
        size === "lg" ? "h-13 px-6 text-base" : "h-11 px-4.5 text-[0.9375rem]"
      }`}
    >
      <PlatformIcon name="discord" className="h-[18px] w-[18px] text-[#5865f2]" />
      {label}
    </a>
  );
}

/** Header slot: the signed-in clipper's avatar and dashboard link, or the sign-in button. */
export async function ViewerChip() {
  const viewer = await getViewer();
  if (!viewer) return <SignInButton label="Sign in" />;
  return (
    <Link
      href="/app"
      className="inline-flex h-11 items-center gap-2.5 rounded-full border border-line-2 pl-1.5 pr-4 text-[0.9375rem] text-bone transition-colors hover:border-bone/40"
    >
      <Avatar src={viewer.avatarUrl} name={viewer.name} size={32} />
      <span className="hidden max-w-[10rem] truncate sm:inline">Dashboard</span>
    </Link>
  );
}

export function ViewerChipFallback() {
  return <span className="inline-block h-11 w-28 rounded-full border border-line" aria-hidden />;
}
