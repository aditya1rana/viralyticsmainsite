"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { startCrossing } from "./crossing";
import { SIDES, type Side } from "./sides";

/** A link to the other side of the site: one page swipes over the other, or on a phone the curtain passes. */
export function SideLink({ to, ...rest }: { to: Side } & Omit<ComponentProps<typeof Link>, "href" | "transitionTypes" | "onNavigate">) {
  const router = useRouter();
  const { href, swipe } = SIDES[to];
  return (
    <Link
      {...rest}
      href={href}
      transitionTypes={[swipe]}
      onNavigate={(e) => {
        if (startCrossing(to, () => router.push(href))) e.preventDefault();
      }}
    />
  );
}
