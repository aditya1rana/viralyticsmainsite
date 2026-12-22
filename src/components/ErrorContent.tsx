"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { site } from "@/lib/site";

/** Shown inside a section's own header and footer when one of its pages fails. Trying again reloads just that page. */
export function ErrorContent({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="mx-auto flex min-h-[70svh] w-full max-w-[1320px] flex-col justify-center px-4 pb-16 pt-28 sm:px-6 lg:px-10" role="alert">
      <h1 className="display text-[clamp(2.6rem,9vw,7rem)]">
        That take <span className="text-signal">didn&apos;t land.</span>
      </h1>
      <p className="mt-6 max-w-xl text-lg text-mute">Something went wrong on our side. Trying again usually fixes it.</p>
      <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <button
          type="button"
          onClick={() => retry()}
          className="group inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-signal px-6 font-medium text-ink transition-[background-color,scale] duration-300 hover:bg-ember active:scale-[0.96]"
        >
          <RotateCw aria-hidden className="h-4 w-4 transition-transform duration-500 group-hover:rotate-180" /> Try again
        </button>
        <a href={`mailto:${site.email}`} className="group inline-flex min-h-11 items-center justify-center text-mute transition-colors hover:text-bone">
          <span className="link-u">Still stuck? Email us</span>
        </a>
      </div>
    </section>
  );
}
