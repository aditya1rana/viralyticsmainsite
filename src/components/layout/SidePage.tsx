import { ViewTransition, type ReactNode } from "react";
import { SIDES, type Side } from "./sides";

/**
 * Everything under the header. Changing sides swipes one page over the other, like changing tabs in a
 * feed app: brands sit on the left, clippers on the right. Moving around within a side doesn't animate
 * this, because the layout holding it stays. Styles are in globals.css under "Changing sides". Phones get
 * SideCurtain instead: this has to photograph both pages whole, which is too much for them.
 */
export function SidePage({ side, children }: { side: Side; children: ReactNode }) {
  const other: Side = side === "brands" ? "clippers" : "brands";
  return (
    <ViewTransition
      default="none"
      enter={{ [SIDES[side].swipe]: side === "brands" ? "side-in-left" : "side-in-right", default: "none" }}
      exit={{ [SIDES[other].swipe]: side === "brands" ? "side-out-left" : "side-out-right", default: "none" }}
    >
      <div className="flex flex-1 flex-col bg-ink">{children}</div>
    </ViewTransition>
  );
}
