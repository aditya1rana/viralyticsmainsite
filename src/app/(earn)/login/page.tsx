import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LogoMark } from "@/components/brand/Logo";
import { SignInButton } from "@/components/earn/ViewerChip";
import { getViewer } from "@/lib/server/auth";
import { isDevLogin } from "@/lib/server/env";
import { safeNext } from "@/lib/server/session";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  denied: "Discord sign-in was cancelled. Try again when you're ready.",
  state: "That sign-in link expired. Start again below.",
  token: "Discord didn't accept the sign-in. Try again in a moment.",
  profile: "We couldn't read your Discord profile. Try again in a moment.",
  config: "Discord sign-in isn't set up on this site yet. Tell the Viralytics team.",
};

async function Panel({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getViewer()) redirect(next);
  const error = params.error ? (ERRORS[params.error] ?? ERRORS.token) : null;
  return (
    <>
      {error && (
        <p role="alert" className="mb-6 rounded-xl border border-blood/40 bg-blood/10 px-4 py-3 text-[0.9375rem] text-[#ffb4a1]">
          {error}
        </p>
      )}
      <SignInButton size="lg" next={next} label="Continue with Discord" />
      {isDevLogin() && (
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-[0.85rem]">
          <span className="w-full text-dim">Local preview</span>
          <a className="rounded-full border border-line-2 px-3 py-1.5 text-mute hover:text-bone" href={`/api/auth/dev?as=100000000000000002&next=${encodeURIComponent(next)}`}>
            Sign in as a clipper
          </a>
          <a className="rounded-full border border-line-2 px-3 py-1.5 text-mute hover:text-bone" href={`/api/auth/dev?as=100000000000000001&next=${encodeURIComponent(next === "/app" ? "/admin" : next)}`}>
            Sign in as an admin
          </a>
        </div>
      )}
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <section className="grid min-h-[72svh] place-items-center px-4 py-16">
      <div className="w-full max-w-md text-center">
        <LogoMark className="mx-auto h-10 w-auto" />
        <h1 className="display mt-8 text-[clamp(2.2rem,6vw,3.2rem)]">Sign in to Viralytics</h1>
        <p className="mx-auto mt-4 max-w-sm text-mute">
          Use the Discord account you&apos;re in the Viralytics server with. We only read your name, avatar and whether you&apos;re in the server.
        </p>
        <div className="mt-9">
          <Suspense fallback={<div className="mx-auto h-13 w-64 rounded-full bg-panel" />}>
            <Panel searchParams={searchParams as Promise<{ next?: string; error?: string }>} />
          </Suspense>
        </div>
        <p className="mt-10 text-[0.9rem] text-dim">
          Not in the server yet?{" "}
          <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="text-mute underline underline-offset-4 hover:text-bone">
            Join the Viralytics Discord
          </a>
        </p>
      </div>
    </section>
  );
}
