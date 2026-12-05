import { site } from "@/lib/site";

/** Shown to signed-in users the bot doesn't see in the Discord server. */
export function MemberNotice({ next = "/app" }: { next?: string }) {
  return (
    <div className="mb-8 flex flex-col gap-4 rounded-[18px] border border-[#5865f2]/40 bg-[#5865f2]/[0.08] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium text-bone">Join the Viralytics Discord to take part</p>
        <p className="mt-1 text-[0.9375rem] text-mute">You can connect accounts now, but joining campaigns and submitting clips needs you in the server.</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full bg-[#5865f2] px-4 text-[0.9rem] font-medium text-white">
          Join the server
        </a>
        <a href={`/api/auth/discord?next=${encodeURIComponent(next)}`} className="inline-flex h-10 items-center rounded-full border border-line-2 px-4 text-[0.9rem] text-bone">
          I&apos;ve joined
        </a>
      </div>
    </div>
  );
}
