import Link from "next/link";
import { Suspense } from "react";
import { getViewer } from "@/lib/server/auth";
import { dashboard } from "@/lib/server/clipper";
import { Avatar } from "@/components/earn/bits";
import { money } from "@/lib/format";
import { GuideButton, WelcomeGuide } from "./WelcomeGuide";

async function EarningsChip() {
  const viewer = await getViewer();
  if (!viewer) return null;
  const d = await dashboard(viewer.id);
  return (
    <Link
      href="/app/payouts"
      className="inline-flex h-10 items-center gap-2 rounded-full border border-line-2 px-4 text-[0.9375rem] text-bone transition-colors hover:border-bone/30"
      title="Estimated earnings not paid out yet"
    >
      <span className="text-mute">Unpaid</span>
      <span className="tabular-nums">{money(d.unpaid, "USD", { cents: true })}</span>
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
      <Link href="/app/profile" aria-label="Your profile" className="hidden rounded-full ring-1 ring-line-2 transition-shadow hover:ring-bone/40 lg:block">
        <Avatar src={viewer.avatarUrl} name={viewer.name} size={38} />
      </Link>
      <WelcomeGuide name={viewer.name.split(" ")[0]} isNew={isNew} />
    </>
  );
}

export function AppTopbar() {
  return (
    <>
      <GuideButton />
      <Suspense fallback={<span className="h-10 w-28 animate-pulse rounded-full bg-panel" />}>
        <EarningsChip />
      </Suspense>
      <Suspense fallback={<span className="hidden h-[38px] w-[38px] rounded-full bg-panel lg:block" />}>
        <Me />
      </Suspense>
    </>
  );
}
