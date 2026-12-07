"use client";

import { useLinkStatus } from "next/link";

/** A small spinner inside a Link while the page it opens is loading. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden className="ml-2 inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null;
}
