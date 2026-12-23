import { site } from "@/lib/site";

/** Shown to signed-in users the bot doesn't see in the Discord server. */
export function MemberNotice({ next = "/app" }: { next?: string }) {
  return (
    <div className="dm-rise mb-10 flex flex-col gap-4 border-l-2 border-[#5865f2] py-1 pl-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[1.0625rem] font-medium text-bone">Join the Viralytics Discord to take part</p>
        <p className="mt-0.5 text-[0.9688rem] text-mute">You can connect accounts now, but joining campaigns and submitting clips needs you in the server.</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-full bg-[#5865f2] px-5 text-[0.9375rem] font-medium text-white">
          Join the server
        </a>
        <a href={`/api/auth/discord?next=${encodeURIComponent(next)}`} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone">
          I&apos;ve joined
        </a>
      </div>
    </div>
  );
}
