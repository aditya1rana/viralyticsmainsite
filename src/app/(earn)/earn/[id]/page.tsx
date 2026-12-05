import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Container } from "@/components/ui/Section";
import { Meter } from "@/components/earn/Meter";
import { BrandTile, PlatformGlyph, PlatformRow, StatusPill } from "@/components/earn/bits";
import { rateLine } from "@/components/earn/CampaignCard";
import { Leaderboard } from "@/components/earn/Feeds";
import { SignInButton } from "@/components/earn/ViewerChip";
import { JoinCampaignForm, SubmitClipForm } from "@/components/app/CampaignForms";
import { getLeaderboard, getPublicCampaign, getTopClips, type CampaignDetail } from "@/lib/server/campaigns";
import { getViewer } from "@/lib/server/auth";
import { joinState } from "@/lib/server/clipper";
import { audienceLabel, nicheLabel, platformInfo } from "@/lib/platforms";
import { compact, money, shortDate, whole } from "@/lib/format";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/earn/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getPublicCampaign(id).catch(() => null);
  if (!c) return { title: "Campaign" };
  const rate = rateLine(c);
  return {
    title: `${c.name}: ${rate.big} ${rate.small}`,
    description: c.description?.slice(0, 160) ?? `Clip for ${c.brandName ?? "this campaign"} on Viralytics and get paid for the views.`,
    alternates: { canonical: `/earn/${c.id}` },
  };
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-8 first:border-t-0 first:pt-0">
      <h2 className="wide text-lg font-semibold text-bone">{title}</h2>
      <div className="mt-3 text-[0.98rem] leading-relaxed text-bone/80">{children}</div>
    </section>
  );
}

const Prose = ({ text }: { text: string }) => (
  <div className="space-y-3 whitespace-pre-line">{text}</div>
);

function Requirements({ c }: { c: CampaignDetail }) {
  const items: [string, string][] = [
    ["Platforms", c.platforms.length ? c.platforms.map((p) => platformInfo[p].label).join(", ") : "Any"],
    ["Connected accounts", c.requireAccounts ? (c.applicationMode === "MANUAL" ? "Required, reviewed by staff" : "Required, approved instantly") : "Not required"],
  ];
  if (c.minAccountFollowers) items.push(["Minimum followers", whole(c.minAccountFollowers)]);
  if (c.maxAccountsPerCreator) items.push(["Accounts per clipper", `Up to ${c.maxAccountsPerCreator}`]);
  if (c.allowedNiches.length) items.push(["Niches", c.allowedNiches.map(nicheLabel).join(", ")]);
  if (c.allowedAudiences.length) items.push(["Audience", c.allowedAudiences.map(audienceLabel).join(", ")]);
  if (c.minViewsPerVideo) items.push(["Minimum views per clip", whole(c.minViewsPerVideo)]);
  if (c.maxViewsPerVideo) items.push(["Paid views per clip", `Up to ${whole(c.maxViewsPerVideo)}`]);
  if (c.maxSubmissionsPerUser) items.push(["Clips per clipper", `Up to ${c.maxSubmissionsPerUser}`]);
  if (c.startsAt) items.push(["Starts", shortDate(c.startsAt)]);
  if (c.endsAt) items.push(["Ends", shortDate(c.endsAt)]);
  return (
    <dl className="grid gap-x-8 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-line py-3 text-[0.9375rem]">
          <dt className="text-mute">{k}</dt>
          <dd className="text-right text-bone">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

async function TopClips({ id }: { id: string }) {
  const clips = await getTopClips(id, 9).catch(() => []);
  if (!clips.length) return <p className="text-mute">No approved clips yet. Be the first.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {clips.map((c, i) => (
        <li key={c.id}>
          <a
            href={c.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex aspect-[9/14] flex-col justify-between overflow-hidden rounded-2xl border border-line bg-panel-2 bg-cover bg-center p-3.5 transition-colors hover:border-line-2"
            style={c.thumbnailUrl ? { backgroundImage: `linear-gradient(to top, rgba(8,8,8,.92), rgba(8,8,8,.1) 55%), url(${JSON.stringify(c.thumbnailUrl)})` } : undefined}
          >
            <span className="flex items-center justify-between text-bone/80">
              <span className="label tabular-nums">{i + 1}</span>
              <PlatformGlyph platform={c.platform} />
            </span>
            <span>
              <span className="display block text-[1.6rem] leading-none text-bone">{compact(c.views)}</span>
              <span className="label mt-1 flex items-center gap-1.5 text-mute">
                views by {c.clipper}
                <ExternalLink className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

async function CampaignLeaders({ id }: { id: string }) {
  const rows = await getLeaderboard({ campaignId: id, take: 10 }).catch(() => []);
  return <Leaderboard rows={rows} empty="No approved clips yet." />;
}

/** Join and submit controls. Reads the session, so it streams in on its own. */
async function ActionPanel({ c }: { c: CampaignDetail }) {
  const viewer = await getViewer();
  const live = c.status === "ACTIVE";
  if (!viewer) {
    return (
      <>
        <p className="text-[0.9375rem] text-mute">Sign in with Discord to join this campaign and submit clips.</p>
        <div className="mt-4">
          <SignInButton next={`/earn/${c.id}`} label="Sign in to join" />
        </div>
      </>
    );
  }
  if (!viewer.isMember) {
    return (
      <>
        <p className="text-[0.9375rem] text-mute">Campaigns run through the Viralytics Discord. Join the server, then come back and sign in again.</p>
        <div className="mt-4 flex flex-col gap-2">
          <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center rounded-full bg-[#5865f2] px-5 text-[0.9375rem] font-medium text-white">
            Join the Discord
          </a>
          <a href={`/api/auth/discord?next=/earn/${c.id}`} className="inline-flex h-11 items-center justify-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone">
            I&apos;ve joined, check again
          </a>
        </div>
      </>
    );
  }
  if (!live) {
    return <p className="text-[0.9375rem] text-mute">{c.status === "PAUSED" ? "This campaign is paused. Clips can't be submitted until it's live again." : "This campaign has ended."}</p>;
  }
  const state = c.requireAccounts ? await joinState(c.id, viewer.id) : null;
  const approved = state?.accounts.some((a) => a.linked === "APPROVED") ?? true;
  return (
    <div className="space-y-6">
      {state && (
        <div>
          <h3 className="font-medium text-bone">{approved ? "Your accounts in this campaign" : "Join with your accounts"}</h3>
          <div className="mt-2">
            <JoinCampaignForm campaignId={c.id} accounts={state.accounts} manual={state.applicationMode === "MANUAL"} maxAccounts={state.maxAccounts} />
          </div>
        </div>
      )}
      {approved ? (
        <div className={state ? "border-t border-line pt-6" : ""}>
          <h3 className="font-medium text-bone">Submit a clip</h3>
          <p className="mb-3 mt-1 text-[0.9375rem] text-mute">Post it first, then paste the link.</p>
          <SubmitClipForm campaignId={c.id} />
        </div>
      ) : null}
    </div>
  );
}

async function CampaignView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getPublicCampaign(id);
  if (!c) notFound();
  const rate = rateLine(c);
  const stats = [
    { v: rate.big, l: rate.small },
    { v: c.budget ? money(c.stats.remaining ?? 0, c.currency) : "No cap", l: c.budget ? `left of ${money(c.budget, c.currency)}` : "budget" },
    { v: compact(c.stats.approvedViews), l: "approved views" },
    { v: whole(c.stats.clippers), l: c.stats.clippers === 1 ? "clipper" : "clippers" },
  ];

  return (
    <>
      <section className="pb-10 pt-8">
        <Container>
          <Link href="/earn#campaigns" className="inline-flex items-center gap-2 text-[0.9375rem] text-mute transition-colors hover:text-bone">
            <ArrowLeft className="h-4 w-4" aria-hidden /> All campaigns
          </Link>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <BrandTile name={c.brandName || c.name} size={44} />
            <span className="text-mute">{c.brandName || "Viralytics"}</span>
            <StatusPill status={c.status} />
            <span className="label text-dim">{c.timeLeft}</span>
          </div>
          <h1 className="display earn-rise mt-6 max-w-4xl text-[clamp(2.4rem,6vw,4.8rem)] text-balance">{c.name}</h1>
          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.l} className="bg-ink p-5 sm:p-6">
                <dt className="sr-only">{s.l}</dt>
                <dd>
                  <span className="display block text-[clamp(1.5rem,3vw,2.3rem)] leading-none text-bone">{s.v}</span>
                  <span className="label mt-2 block text-mute">{s.l}</span>
                </dd>
              </div>
            ))}
          </dl>
          <Meter value={c.stats.progress} ticks={96} height={28} className="mt-5" />
        </Container>
      </section>

      <Container className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {c.description && (
            <Block title="The brief">
              <Prose text={c.description} />
            </Block>
          )}
          {c.instructions && (
            <Block title="How to post">
              <Prose text={c.instructions} />
            </Block>
          )}
          {c.guidelines && (
            <Block title="Content guidelines">
              <Prose text={c.guidelines} />
            </Block>
          )}
          {c.rules && (
            <Block title="Rules">
              <ul className="space-y-2">
                {c.rules.split("\n").filter(Boolean).map((r) => (
                  <li key={r} className="flex gap-3">
                    <span className="mt-2.5 h-1 w-3 shrink-0 bg-signal" aria-hidden />
                    <span>{r.replace(/^[-•*]\s*/, "")}</span>
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {c.hashtags.length > 0 && (
            <Block title="Hashtags">
              <p className="flex flex-wrap gap-2">
                {c.hashtags.map((h) => (
                  <span key={h} className="rounded-full border border-line-2 px-3 py-1 text-[0.9rem] text-bone">
                    {h}
                  </span>
                ))}
              </p>
            </Block>
          )}
          <Block title="Requirements">
            <Requirements c={c} />
          </Block>
          <Block title="Top clips">
            <Suspense fallback={<div className="h-64 rounded-2xl bg-panel" />}>
              <TopClips id={c.id} />
            </Suspense>
          </Block>
          <Block title="Leaderboard">
            <Suspense fallback={<div className="h-64 rounded-2xl bg-panel" />}>
              <CampaignLeaders id={c.id} />
            </Suspense>
          </Block>
        </div>

        <aside className="lg:col-span-4">
          <div className="rounded-[20px] border border-line bg-panel p-5 sm:p-6 lg:sticky lg:top-[92px]">
            <div className="mb-5 flex items-center justify-between">
              <PlatformRow platforms={c.platforms} />
              <span className="label text-mute">{whole(c.stats.submissions)} clips submitted</span>
            </div>
            <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-panel-2" />}>
              <ActionPanel c={c} />
            </Suspense>
          </div>
        </aside>
      </Container>
    </>
  );
}

export default function CampaignPage({ params }: PageProps<"/earn/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-[70svh]" />}>
      <CampaignView params={params} />
    </Suspense>
  );
}
