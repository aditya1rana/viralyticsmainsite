import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Section";
import { SIDES, type Side } from "./sides";

/**
 * The last line of each home page: a way across to the other side, for someone who read this far and is on
 * the wrong one. The whole band is the link; it fills with orange from the side you'd be heading to.
 */
export function SideBand({ to, title, body }: { to: Side; title: string; body: string }) {
  const right = to === "clippers";
  return (
    <section className="border-t border-line">
      <Link
        href={SIDES[to].href}
        transitionTypes={[SIDES[to].swipe]}
        className="group relative isolate block overflow-hidden py-9 transition-colors duration-300 hover:text-ink active:text-ink sm:py-12"
      >
        <span
          aria-hidden
          className={`absolute inset-0 -z-10 scale-x-0 bg-signal transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 group-active:scale-x-100 ${right ? "origin-right" : "origin-left"}`}
        />
        <Container className="flex items-center justify-between gap-6">
          <span>
            <span className="display block text-balance text-[clamp(1.7rem,4.6vw,3.6rem)]">{title}</span>
            <span className="mt-3 block text-mute transition-colors duration-300 group-hover:text-ink/75 group-active:text-ink/75 sm:text-lg">{body}</span>
          </span>
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-signal text-ink transition-[background-color,color,translate] duration-500 ease-[var(--ease-out-expo)] group-hover:bg-ink group-hover:text-signal sm:h-16 sm:w-16">
            <ArrowRight aria-hidden className={`h-6 w-6 transition-transform duration-500 ease-[var(--ease-out-expo)] ${right ? "group-hover:translate-x-1" : "rotate-180 group-hover:-translate-x-1"}`} />
          </span>
        </Container>
      </Link>
    </section>
  );
}
