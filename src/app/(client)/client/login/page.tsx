import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getClientViewer } from "@/lib/server/clients";
import { ClientSignInForm } from "@/components/client/ClientSignInForm";

// Per-client page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata: Metadata = { title: "Sign in" };

const CLIPS = ["peanuts-new-car", "london-blackjack", "brenduh-duet"];

export default async function ClientLogin() {
  if (await getClientViewer()) redirect("/client");
  return (
    <div className="grid items-center gap-x-16 gap-y-12 pt-4 sm:pt-10 lg:min-h-[calc(100dvh-220px)] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:pt-0">
      <div className="mx-auto w-full max-w-[440px] lg:mx-0">
        <h1 className="display text-[clamp(2.6rem,6vw,4rem)] text-bone">
          <span className="dtitle">
            <span>Your campaign</span>
          </span>
          <span className="dtitle">
            <span style={{ animationDelay: "80ms" }}>reports</span>
          </span>
        </h1>
        <p className="dm-rise mt-4 text-[1.0313rem] leading-relaxed text-mute [--i:3]">Sign in with the username and password your Viralytics contact sent you.</p>
        <div className="dm-rise [--i:5]">
          <ClientSignInForm />
        </div>
      </div>
      {/* Real clips from past campaigns, beside the form where there's room. */}
      <div aria-hidden className="dm-list hidden grid-cols-3 gap-4 lg:grid">
        {CLIPS.map((n, i) => (
          <div key={n} className={["mt-16", "-mt-4", "mt-24"][i]}>
            <div className="relative aspect-[9/16] overflow-hidden rounded-[14px]">
              <Image src={`/reels/${n}.jpg`} alt="" fill sizes="18vw" className="object-cover" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
