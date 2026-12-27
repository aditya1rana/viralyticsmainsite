import Link from "next/link";
import { Check, CircleCheck, ExternalLink, FolderOpen, Lock } from "lucide-react";
import { Meter } from "@/components/earn/Meter";
import { Num } from "@/components/app/Num";
import { SignInButton } from "@/components/earn/ViewerChip";
import { JoinCampaignForm, JoinOpenForm } from "@/components/app/CampaignForms";
import { getCampaignContent, LINK_RE, type CampaignDetail, type ContentLink } from "@/lib/server/campaigns";
import { getViewer } from "@/lib/server/auth";
import { hasJoined, joinState } from "@/lib/server/clipper";
import { removalFrom } from "@/lib/server/membership";
import { audienceLabel, nicheLabel, platformInfo } from "@/lib/platforms";
import { compact, money, shortDate, whole } from "@/lib/format";
import { site } from "@/lib/site";

const LINKS = new RegExp(LINK_RE.source, "g");

/** Campaign text as written, with any web address in it made a link. */
export function Prose({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(LINKS)) {
    parts.push(text.slice(at, m.index));
    parts.push(
      <a key={m.index} href={m[0]} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-signal underline underline-offset-2 hover:text-ember">
        {m[0]}
      </a>,
    );
    at = m.index + m[0].length;
  }
  parts.push(text.slice(at));
  return <div className="space-y-3 whitespace-pre-line">{parts}</div>;
}

export function RulesList({ text }: { text: string }) {
  return (
    <ul className="space-y-2.5">
      {text
        .split("\n")
        .map((r) => r.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean)
        .map((r) => (
          <li key={r} className="flex gap-3">
            <span className="mt-2.5 h-1 w-3 shrink-0 bg-signal" aria-hidden />
            <span>{r}</span>
          </li>
        ))}
    </ul>
  );
}

// A list for a value cell: each item's own words stay together, so a narrow screen breaks between
// "TikTok," and "YouTube Shorts" rather than inside "YouTube Shorts".
const NBSP = String.fromCharCode(160);
const list = (items: string[]) => items.map((x) => x.replaceAll(" ", NBSP)).join(", ");

/** Every eligibility and limit rule, as label/value rows. */
export function Requirements({ c, single = false }: { c: CampaignDetail; single?: boolean }) {
  const items: [string, string][] = [
    ["Platforms", c.platforms.length ? list(c.platforms.map((p) => platformInfo[p].label)) : "Any"],
    ["Connected accounts", c.requireAccounts ? (c.applicationMode === "MANUAL" ? "Required, reviewed by the team" : "Required, approved instantly") : "Not required"],
  ];
  if (c.requireAccounts && c.maxAccountsPerCreator && c.maxAccountsPerCreator > 0) items.push(["Accounts per clipper", `Up to ${c.maxAccountsPerCreator}`]);
  if (c.minAccountFollowers) items.push(["Minimum followers", whole(c.minAccountFollowers)]);
  if (c.allowedNiches.length) items.push(["Niches", list(c.allowedNiches.map(nicheLabel))]);
  if (c.allowedAudiences.length) items.push(["Audience", list(c.allowedAudiences.map(audienceLabel))]);
  if (c.minViewsPerVideo) items.push(["Minimum views per clip", whole(c.minViewsPerVideo)]);
  if (c.maxViewsPerCreator) items.push(["Paid views per clipper", `Up to ${whole(c.maxViewsPerCreator)}`]);
  if (c.maxSubmissionsPerUser) items.push(["Clips per clipper", `Up to ${c.maxSubmissionsPerUser}`]);
  if (c.endsAt) items.push(["Ends", shortDate(c.endsAt)]);
  return (
    <dl className={`grid gap-x-8 ${single ? "" : "sm:grid-cols-2"}`}>
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-line py-3 text-[0.9375rem]">
          <dt className="shrink-0 text-mute">{k}</dt>
          <dd className="min-w-0 text-right text-bone [text-wrap:balance]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The payout numbers a clipper checks before joining. The rate and any limits the campaign sets are
 * figures; limits it leaves open are listed underneath as short notes, instead of figures reading "None".
 */
export function PayoutTiles({ c }: { c: CampaignDetail }) {
  const m = (n: number) => money(n, c.currency, { cents: true });
  const rate = [
    c.cpm ? { l: "Per 1,000 views", v: m(c.cpm) } : null,
    c.payPerApproved ? { l: "Per approved clip", v: m(c.payPerApproved) } : null,
  ].filter((t) => t != null);
  if (!rate.length) rate.push({ l: "Rate", v: "In the brief" });
  const limits: { l: string; v: string | null; open: string }[] = [
    { l: "Minimum views to be paid", v: c.limits.minViewsForPayout ? compact(c.limits.minViewsForPayout) : null, open: "No minimum views" },
    { l: "Most paid per clipper", v: c.limits.maxPerCreator != null ? m(c.limits.maxPerCreator) : null, open: "No cap per clipper" },
    { l: "Clips per clipper", v: c.maxSubmissionsPerUser ? `Up to ${c.maxSubmissionsPerUser}` : null, open: "Unlimited clips" },
  ];
  const set = limits.filter((x) => x.v != null);
  const open = limits.filter((x) => x.v == null);
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
        {rate.map((t) => (
          <div key={t.l} className="flex flex-col-reverse justify-end">
            <dt className="mt-2 text-[0.9rem] leading-snug text-mute">{t.l}</dt>
            <dd className="display text-[2.2rem] leading-none text-signal">{t.v}</dd>
          </div>
        ))}
        {set.map((t) => (
          <div key={t.l} className="flex flex-col-reverse justify-end">
            <dt className="mt-2 text-[0.9rem] leading-snug text-mute">{t.l}</dt>
            <dd className="display text-[2.2rem] leading-none text-bone">{t.v}</dd>
          </div>
        ))}
      </dl>
      {open.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2" aria-label="Limits this campaign doesn't set">
          {open.map((x) => (
            <li key={x.l} className="inline-flex items-center gap-2 text-[0.9375rem] text-mute">
              <Check className="h-4 w-4 text-go" aria-hidden />
              {x.open}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * Everything the team wrote for clippers beyond the pitch: how to set up and post, hashtags, rules and
 * content guidelines. Shown to everyone, so clippers know exactly what they're signing up for.
 */
type SectionLike = (p: { title: string; children: React.ReactNode }) => React.ReactNode;

export function CampaignDetails({ c, Section }: { c: CampaignDetail; Section: SectionLike }) {
  return (
    <>
      {c.instructions && (
        <Section title="How to post">
          <Prose text={c.instructions} />
        </Section>
      )}
      {c.hashtags.length > 0 && (
        <Section title="Hashtags">
          <p className="flex flex-wrap gap-x-5 gap-y-1.5 text-[1.0625rem] text-bone">
            {c.hashtags.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </p>
        </Section>
      )}
      {c.rules && (
        <Section title="Rules">
          <RulesList text={c.rules} />
        </Section>
      )}
      {c.guidelines && (
        <Section title="Content guidelines">
          <Prose text={c.guidelines} />
        </Section>
      )}
    </>
  );
}

/** Content folders and example links, one per line. Only ever rendered for clippers in the campaign. */
export function ContentLinks({ links }: { links: ContentLink[] }) {
  return (
    <ul className="border-b border-line">
      {links.map((l) => (
        <li key={l.url} className="border-t border-line">
          <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="group flex min-h-14 items-center gap-4 py-3 text-bone transition-colors hover:text-signal">
            <FolderOpen className="h-5 w-5 shrink-0 text-signal" strokeWidth={1.8} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-[1.0313rem]">{l.label}</span>
            <ExternalLink className="h-4 w-4 shrink-0 text-dim transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Shown in place of the content to anyone not in the campaign yet. */
export function ContentLock({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-start gap-4 border-y border-line py-5 ${className}`}>
      <Lock className="mt-0.5 h-5 w-5 shrink-0 text-mute" strokeWidth={1.8} aria-hidden />
      <div>
        <p className="font-medium text-bone">Content opens once you join</p>
        <p className="mt-1 text-[0.9688rem] leading-relaxed text-mute">The content folders for this campaign show here as soon as you&apos;re in.</p>
      </div>
    </div>
  );
}

/**
 * On the public page, under the brief: the content and a way into the dashboard for clippers in the
 * campaign, or the lock for everyone else. Reads the session, so callers stream it in on its own.
 */
export async function JoinedContent({ id, hasContent, Section }: { id: string; hasContent: boolean; Section: SectionLike }) {
  const viewer = await getViewer();
  const joined = viewer ? await hasJoined(id, viewer.id) : false;
  if (!joined) return hasContent ? <ContentLock className="mt-2" /> : null;
  const links = hasContent ? await getCampaignContent(id) : [];
  return (
    <>
      {links.length > 0 && (
        <Section title="Content">
          <ContentLinks links={links} />
        </Section>
      )}
      <Link href={`/app/campaigns/${id}`} className="mt-2 flex items-start gap-4 border-y border-line py-5 transition-colors [&:hover_.font-medium]:text-signal">
        <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-go" aria-hidden />
        <span>
          <span className="block font-medium text-bone">You&apos;re in this campaign</span>
          <span className="mt-0.5 block text-[0.9375rem] text-mute">Open it in your dashboard to submit clips and see your earnings.</span>
        </span>
      </Link>
    </>
  );
}

/** Budget and how much of it is left. Campaign-wide clip and clipper counts stay with the team. */
export function BudgetCard({ c, children }: { c: CampaignDetail; children?: React.ReactNode }) {
  const left = c.budget ? (c.stats.remaining ?? 0) : null;
  return (
    <div data-dm className="drule pt-4">
      <p className="text-[0.9375rem] text-mute">{left != null ? "Budget left" : "Budget"}</p>
      <p className="display mt-2 text-[2.6rem] text-bone" style={{ lineHeight: 1 }}>
        <Num value={left != null ? money(left, c.currency) : "Open"} />
      </p>
      {c.budget ? (
        <>
          <Meter value={c.stats.progress} ticks={40} height={18} className="mt-4" />
          <p className="mt-3 text-[0.9rem] text-mute">
            <span className="tabular-nums text-bone">{Math.round(c.stats.progress * 100)}%</span> used of {money(c.budget, c.currency)}
          </p>
        </>
      ) : (
        <p className="mt-3 text-[0.9rem] text-mute">No fixed budget. It keeps paying until the team closes the campaign.</p>
      )}
      {children}
    </div>
  );
}

/** In place of the join controls for someone the team took out of the campaign. */
export function Removed({ note, submitHref }: { note: string | null; /** Their clips and earnings here, which stay theirs to see. */ submitHref?: string }) {
  return (
    <div>
      <h2 className="font-medium text-bone">You were removed from this campaign</h2>
      <p className="mt-1 text-[0.9375rem] text-mute">You can&apos;t send new clips to it. Clips you already sent and what they earned stay on your account.</p>
      {note && (
        <div className="mt-4 border-l-2 border-[#ff7a5c] py-0.5 pl-4">
          <p className="text-[0.9375rem] font-medium text-[#ff9a80]">Why</p>
          <p className="mt-1 whitespace-pre-line break-words text-[0.9688rem] text-bone">{note}</p>
        </div>
      )}
      <div className="mt-4 flex flex-col gap-2">
        {submitHref && (
          <Link href={submitHref} className="inline-flex h-12 items-center justify-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone transition-colors hover:border-bone/40">
            See your clips here
          </Link>
        )}
        <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="hit w-fit text-[0.9375rem] text-mute transition-colors hover:text-bone">
          Think it&apos;s a mistake? Ask in the Discord
        </a>
      </div>
    </div>
  );
}

/** Join and submit controls. Reads the session, so callers stream it in on its own. */
export async function ActionPanel({ c, here }: { c: CampaignDetail; here: string }) {
  const viewer = await getViewer();
  const live = c.status === "ACTIVE";
  const closed = c.status === "PAUSED" ? "This campaign is paused. You can join once it's live again." : "This campaign has ended and isn't taking new clippers.";
  if (!viewer && !live) {
    return (
      <>
        <p className="text-[0.9375rem] text-mute">{closed}</p>
        <Link href="/earn#campaigns" className="mt-4 inline-flex h-12 items-center justify-center rounded-full border border-line-2 px-6 text-[0.9375rem] text-bone transition-colors hover:border-bone/40">
          See live campaigns
        </Link>
      </>
    );
  }
  if (!viewer) {
    return (
      <>
        <p className="text-[0.9375rem] text-mute">Sign in with Discord or Google to join this campaign and submit clips.</p>
        <div className="mt-4">
          <SignInButton next={here} label="Sign in to join" />
        </div>
      </>
    );
  }
  if (!viewer.canClip) {
    return (
      <>
        <p className="text-[0.9375rem] text-mute">Campaigns run through the Viralytics Discord. Join the server, then come back and sign in again.</p>
        <div className="mt-4 flex flex-col gap-2">
          <a href={site.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center rounded-full bg-[#5865f2] px-5 text-[0.9375rem] font-medium text-white">
            Join the Discord
          </a>
          <a href={`/api/auth/discord?next=${encodeURIComponent(here)}`} className="inline-flex h-12 items-center justify-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone">
            I&apos;ve joined, check again
          </a>
        </div>
      </>
    );
  }
  const [state, joined, removal] = await Promise.all([joinState(c.id, viewer.id), hasJoined(c.id, viewer.id), removalFrom(c.id, viewer.id)]);
  const submitHref = `/app/campaigns/${c.id}/submit`;
  const inApp = here.startsWith("/app/");

  if (removal) return <Removed note={removal.note} submitHref={submitHref} />;
  if (joined) {
    return (
      <div className="space-y-6">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[0.9375rem] text-go">
            <CircleCheck className="h-4 w-4" aria-hidden /> You&apos;re in this campaign
          </p>
          <p className="mt-2 text-[0.9375rem] text-mute">
            {live ? "Post the clip on your account first, then submit the link. Your clips and earnings here are on the same page." : "This campaign isn't taking clips right now. Your clips and earnings in it are still there."}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Link href={submitHref} className="inline-flex h-12 items-center justify-center rounded-full bg-signal px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-ember">
              {live ? "Submit a clip" : "See your clips"}
            </Link>
            {!inApp && (
              <Link href={`/app/campaigns/${c.id}`} className="inline-flex h-12 items-center justify-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
                Rules
              </Link>
            )}
          </div>
        </div>
        {live && c.requireAccounts && state && (
          <div className="border-t border-line pt-6">
            <h2 className="font-medium text-bone">Your accounts in this campaign</h2>
            <div className="mt-2">
              <JoinCampaignForm campaignId={c.id} accounts={state.accounts} manual={state.applicationMode === "MANUAL"} maxAccounts={state.maxAccounts} declineNote={state.declineNote} />
            </div>
          </div>
        )}
      </div>
    );
  }
  if (!live) {
    return <p className="text-[0.9375rem] text-mute">{closed}</p>;
  }
  if (!state) return null;
  if (!c.requireAccounts) {
    return (
      <div>
        <h2 className="font-medium text-bone">Join this campaign</h2>
        <p className="mb-4 mt-1 text-[0.9375rem] text-mute">No accounts needed. Join, then submit clips from any of your pages.</p>
        <JoinOpenForm campaignId={c.id} />
      </div>
    );
  }
  const waiting = state.accounts.some((a) => a.linked === "PENDING");
  return (
    <div>
      <h2 className="font-medium text-bone">{waiting ? "Waiting for the team" : "Join with your accounts"}</h2>
      {waiting && <p className="mb-3 mt-1 text-[0.9375rem] text-mute">The team is checking your accounts. Once one is approved, you can submit clips.</p>}
      <div className="mt-2">
        <JoinCampaignForm campaignId={c.id} accounts={state.accounts} manual={state.applicationMode === "MANUAL"} maxAccounts={state.maxAccounts} declineNote={state.declineNote} />
      </div>
    </div>
  );
}
