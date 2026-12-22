import Link from "next/link";
import { Suspense } from "react";
import { getViewer } from "@/lib/server/auth";
import { dashboard } from "@/lib/server/clipper";
import { Avatar } from "@/components/earn/bits";
import { money } from "@/lib/format";
import { site } from "@/lib/site";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { GuideButton, WelcomeGuide } from "./WelcomeGuide";
import { ChartColumn } from "lucide-react";

async function EarningsChip() {
  const viewer = await getViewer();
  if (!viewer) return null;
  const d = await dashboard(viewer.id);
  return (
    <Link
      href="/app/payouts"
      className="group inline-flex h-11 items-center gap-2 px-2 text-[0.9688rem] text-bone"
      title="Estimated earnings not paid out yet"
    >
      <span className="text-mute max-[359px]:sr-only">Unpaid</span>
      <span className="tabular-nums transition-colors group-hover:text-signal">{money(d.unpaid, "USD", { cents: true })}</span>
    </Link>
  );
}

/** On every page while the clipper has clips whose analytics they still need to upload. */
async function AnalyticsAlert() {
  const viewer = await getViewer();
  if (!viewer) return null;
  const { analyticsToUpload: n } = await dashboard(viewer.id);
  if (!n) return null;
  return (
    <Link
      href="/app/clips?status=APPROVED#analytics"
      className="inline-flex h-11 items-center gap-2 rounded-full bg-signal px-4 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-ember"
      title={`Upload analytics for ${n} approved clip${n === 1 ? "" : "s"}`}
    >
      <ChartColumn className="h-4 w-4" aria-hidden />
      <span className="hidden sm:inline">Upload analytics</span>
      <span className="tabular-nums">{n}</span>
    </Link>
  );
}

async function Me() {
  const viewer = await getViewer();
  if (!viewer) return null;
  // Only someone who hasn't done anything yet is new: no account, campaign or clip on their dashboard.
  const d = await dashboard(viewer.id);
  const isNew = d.verifiedAccounts + d.pendingAccounts + d.campaigns + d.submissions === 0;
  return (
    <>
      <Link href="/app/profile" aria-label="Your profile" className="ml-1 hidden rounded-full ring-1 ring-line-2 transition-shadow hover:ring-bone/40 lg:block">
        <Avatar src={viewer.avatarUrl} name={viewer.name} size={38} />
      </Link>
      <WelcomeGuide name={viewer.name.split(" ")[0]} isNew={isNew} />
    </>
  );
}

function DiscordButton() {
  return (
    <a
      href={site.discordUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="hidden h-11 w-11 place-items-center rounded-full text-mute transition-colors hover:bg-bone/5 hover:text-[#8891f7] sm:grid"
      aria-label="Join the Viralytics Discord"
      title="Join the Viralytics Discord"
    >
      <PlatformIcon name="discord" className="h-[18px] w-[18px]" />
    </a>
  );
}

export function AppTopbar() {
  return (
    <>
      <Suspense fallback={null}>
        <AnalyticsAlert />
      </Suspense>
      <DiscordButton />
      <GuideButton />
      <Suspense fallback={<span className="skel h-4 w-24 rounded" />}>
        <EarningsChip />
      </Suspense>
      <Suspense fallback={<span className="hidden h-[38px] w-[38px] rounded-full bg-panel lg:block" />}>
        <Me />
      </Suspense>
    </>
  );
}

/** At the foot of the phone menu, where the top bar has no room for it. */
export function AppMenuMore() {
  return (
    <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center gap-3 text-[0.9688rem] text-mute hover:text-bone">
      <PlatformIcon name="discord" className="h-[18px] w-[18px]" /> Viralytics Discord
    </a>
  );
}
