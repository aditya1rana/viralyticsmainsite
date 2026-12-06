import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";
import { site } from "@/lib/site";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DiscordLive } from "@/components/DiscordLive";

export default function NotFound() {
  return (
    <>
    <Header discord={<DiscordLive />} />
    <main id="main" className="flex-1">
    <section className="relative isolate flex min-h-[80svh] items-center overflow-hidden pt-[68px]">
      <div aria-hidden className="grid-lines absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <Container>
        <p className="label flex items-center gap-3 text-mute">
          <span className="rec-dot" aria-hidden /> Signal lost · 404
        </p>
        <h1 className="display mt-6 text-[clamp(3rem,10vw,8rem)]">
          This clip <span className="text-signal">didn&apos;t make the cut.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-mute">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Button href="/" size="lg" arrow={false}>
            Back to home
          </Button>
          <Button href={site.bookingUrl} variant="ghost" size="lg">
            Book a strategy call
          </Button>
        </div>
        <p className="mt-10 text-sm text-dim">
          Looking for something specific? Try <Link href="/services" className="text-mute underline underline-offset-4 hover:text-bone">services</Link>,{" "}
          <Link href="/campaigns" className="text-mute underline underline-offset-4 hover:text-bone">campaigns</Link> or{" "}
          <Link href="/docs" className="text-mute underline underline-offset-4 hover:text-bone">docs</Link>.
        </p>
      </Container>
    </section>
    </main>
    <Footer />
    </>
  );
}
