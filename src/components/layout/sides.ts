/** The two halves of the site. The header's switch, the page swipe and links across all read from here. */
export type Side = "brands" | "clippers";

export const SIDES: Record<Side, { href: string; label: string; short: string; swipe: string }> = {
  brands: { href: "/", label: "Brands & creators", short: "Brands", swipe: "to-brands" },
  clippers: { href: "/earn", label: "Clippers", short: "Clippers", swipe: "to-clippers" },
};
