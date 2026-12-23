"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A link that gets its page ready when it is pointed at, touched or focused, not when it scrolls into view.
 * For places with many links at once (the footer): loading them all together made phones stutter there.
 */
export function CalmLink(props: ComponentProps<typeof Link>) {
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  return <Link {...props} prefetch={wanted ? null : false} onPointerEnter={want} onFocus={want} />;
}
