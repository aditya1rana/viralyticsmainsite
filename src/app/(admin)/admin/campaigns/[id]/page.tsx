import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { CLIPPER_CAMPAIGNS_SINCE } from "@/lib/server/campaigns";
import { adminCampaign, adminCampaignInsight, adminSubmissions, campaignClippers } from "@/lib/server/admin";
import { campaignPeople } from "@/lib/server/campaignPeople";
import { clientsForCampaign } from "@/lib/server/clients";
import { campaignStatusAction, reviewApplicationAction, stopAnalyticsAction } from "@/app/actions/admin";
import { analyticsCampaigns } from "@/lib/server/clipAnalytics";
import { COLLECTING_ANALYTICS } from "@/lib/clipAnalytics";
import { PageTitle, Panel, Stat, Stats, Table } from "@/components/app/Shell";
import { ghostButton, primaryButton } from "@/components/app/Cards";
import { LongTable } from "@/components/app/LongTable";
import { Num } from "@/components/app/Num";
import { ActionButton } from "@/components/admin/ActionButton";
import { CampaignQuickEdit } from "@/components/admin/CampaignQuickEdit";
import { AddClipsForm } from "@/components/admin/AddClipsForm";
import { CampaignPeopleList } from "@/components/admin/CampaignPeopleList";
import { ClipGrid } from "@/components/admin/ClipGrid";
import { SyncViewsButtons } from "@/components/admin/ViewSync";
import { toClipRows } from "@/components/admin/clipRows";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { Meter } from "@/components/earn/Meter";
import { Avatar, Pill, PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { rateLine } from "@/components/earn/CampaignCard";
import { Requirements } from "@/components/campaign/Parts";
import { CampaignArt } from "@/components/campaign/Art";
import { compact, count, money, shortDate, whole } from "@/lib/format";
import { audienceLabel, nicheLabel, platformInfo, type PlatformKey } from "@/lib/platforms";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Campaign" };

/** How far the campaign's clippers are with their analytics, with the way to review or stop asking. */
function AnalyticsPanel({ id, a }: { id: string; a: Awaited<ReturnType<typeof analyticsCampaigns>>[number] }) {
  const rows = [
    { l: "To review", v: a.pending },
    { l: "Approved", v: a.approved },
    { l: "Sent back", v: a.rejected },
    { l: "Not uploaded", v: a.missing },
  ];
  return (
    <Panel
      title="Clip analytics"
      className="mt-14"
      hint="Clippers upload screenshots or a screen recording for each approved clip. Their earnings here are paid once all of theirs are approved."
      action={
        <ActionButton action={stopAnalyticsAction} fields={{ id }} confirm="Stop asking for analytics? Clippers' earnings here can then be paid without them.">
          Stop asking
        </ActionButton>
      }
    >
      <Stats className="grid-cols-2 sm:grid-cols-4">
        {rows.map((r) => (
          <Stat key={r.l} label={r.l} value={whole(r.v)} />
        ))}
      </Stats>
      <Link href={`/admin/analytics?campaign=${id}`} className={`${primaryButton} mt-8`}>
        Review analytics
      </Link>
    </Panel>
  );
}

export default async function AdminCampaign({ params }: PageProps<"/admin/campaigns/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [c, x, clients, clips, clippers, analyticsList, people] = await Promise.all([
    adminCampaign(id),
    adminCampaignInsight(id),
    clientsForCampaign(id),
    adminSubmissions({ campaign: id }),
    campaignClippers(id),
    analyticsCampaigns(),
    campaignPeople(id, { take: 3 }),
  ]);
  if (!c || !x || !people) notFound();
  const analytics = analyticsList.find((a) => a.id === c.id);
  const rate = rateLine(c);
  const reviewed = x.approved + x.rejected;

  return (
    <>
      <PageTitle
        title={c.name}
        back={{ href: "/admin/campaigns", label: "Campaigns" }}
        sub={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {c.over ? <Pill tone="warn">End date passed</Pill> : <StatusPill status={c.status} />}
            {c.analyticsRequired && <Pill tone="warn">Analytics needed</Pill>}
            {c.createdAt < CLIPPER_CAMPAIGNS_SINCE && <Pill>Hidden from clippers</Pill>}
            <span>
              {[
                c.brandName || "No brand set",
                `${rate.big} ${rate.small}`,
                c.applicationMode === "MANUAL" ? "accounts reviewed by the team" : c.requireAccounts ? "accounts approved instantly" : "no accounts needed",
                !c.over && c.timeLeft.toLowerCase(),
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </span>
        }
        action={
          <div className="flex flex-wrap gap-2">
            {c.status === "ACTIVE" && (
              <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "PAUSED" }} small={false}>
                Pause
              </ActionButton>
            )}
            {(c.status === "PAUSED" || c.status === "DRAFT") && (
              <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "ACTIVE" }} variant="primary" small={false}>
                Go live
              </ActionButton>
            )}
            {(c.status === "ACTIVE" || c.status === "PAUSED") && (
              <ActionButton action={campaignStatusAction} fields={{ id: c.id, status: "CLOSED" }} variant="danger" small={false} confirm={`End "${c.name}"? It stops taking clips.`}>
                End
              </ActionButton>
            )}
            {!c.analyticsRequired && c.status !== "DRAFT" && (
              <ActionButton
                action={campaignStatusAction}
                fields={{ id: c.id, status: COLLECTING_ANALYTICS }}
                small={false}
                confirm={`Pause "${c.name}" and ask its clippers for analytics? Everyone with approved clips gets a Discord DM and a notice on the website, and their earnings here wait until you approve their analytics. To keep it live and still ask, tick "Analytics needed" in the editor instead.`}
              >
                Collect analytics
              </ActionButton>
            )}
            <Link href={`/admin/campaigns/${c.id}/edit`} className={primaryButton}>
              Edit everything
            </Link>
            <Link href={`/admin/campaigns/${c.id}/people`} className={ghostButton}>
              People
            </Link>
            {c.status !== "DRAFT" && (
              <Link href={`/earn/${c.id}`} className={ghostButton}>
                Public page <ExternalLink className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </div>
        }
      />

      <section aria-label="Budget" className="@container">
        <p className="dm-rise text-[1.0313rem] text-mute">{c.budget != null ? `Left of the ${money(c.budget, c.currency)} budget` : "Earned so far, no budget cap"}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <p className="display text-[clamp(3.2rem,13cqi,7rem)] text-bone" style={{ lineHeight: 0.95 }}>
            <Num value={money(c.budget != null ? Math.max(0, c.stats.remaining ?? 0) : c.stats.spent, c.currency)} />
          </p>
          {c.budget != null && (
            <p className="dm-rise text-mute [--i:6]">
              Budget used: <span className="tabular-nums text-bone">{money(c.stats.spent, c.currency)}</span> of {money(c.budget, c.currency)}, {Math.round(c.stats.progress * 100)}% used
            </p>
          )}
        </div>
        <Meter value={c.stats.progress} ticks={96} height={22} className="mt-6" />
      </section>

      <div className="mt-12">
        <Stats className="grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
          <Stat label="Clips submitted" value={whole(c.stats.submissions)} hint={c.maxTotalSubmissions ? `limit ${whole(c.maxTotalSubmissions)}` : undefined} href={`/admin/clips?campaign=${c.id}`} />
          <Stat label="Waiting for review" value={whole(x.pending)} hint={`${whole(x.rejected)} rejected`} href={`/admin/clips?campaign=${c.id}&status=PENDING`} />
          <Stat label="Approved" value={whole(x.approved)} hint={reviewed ? `${Math.round((x.approved / reviewed) * 100)}% of reviewed` : "None reviewed"} href={`/admin/clips?campaign=${c.id}&status=APPROVED`} />
          <Stat label="Approved views" value={compact(c.stats.approvedViews)} hint={`${compact(x.totalViews)} on all clips`} />
          <Stat label="People in" value={whole(people.counts.in)} hint={`${whole(c.stats.clippers)} sent clips`} href={`/admin/campaigns/${c.id}/people?show=in`} />
          <Stat label="Accounts in" value={whole(x.accountsApproved)} hint={`${x.accountsPending} waiting, ${x.accountsRejected} declined`} href={`/admin/campaigns/${c.id}/people`} />
        </Stats>
      </div>

      <Panel title="Edit this campaign" className="mt-14" action={<Link href={`/admin/campaigns/${c.id}/edit`}>Full editor</Link>}>
        <CampaignQuickEdit
          c={{
            id: c.id,
            name: c.name,
            status: c.status,
            analyticsRequired: c.analyticsRequired,
            currency: c.currency,
            budget: c.budget,
            cpm: c.cpm,
            payPerApproved: c.payPerApproved,
            minViewsPerVideo: c.minViewsPerVideo,
            maxViewsPerVideo: c.maxViewsPerVideo,
            maxViewsPerCreator: c.maxViewsPerCreator,
            maxSubmissionsPerUser: c.maxSubmissionsPerUser,
            maxTotalSubmissions: c.maxTotalSubmissions,
          }}
        />
      </Panel>

      <Panel
        title="People in this campaign"
        className="mt-14"
        hint={[
          `${count(people.counts.in, "person", "people")} in`,
          people.counts.waiting > 0 && `${whole(people.counts.waiting)} waiting for approval`,
          people.counts.declined > 0 && `${whole(people.counts.declined)} declined`,
          people.counts.removed > 0 && `${whole(people.counts.removed)} removed`,
        ]
          .filter(Boolean)
          .join(", ")}
        action={<Link href={`/admin/campaigns/${c.id}/people`}>See everyone</Link>}
      >
        {people.rows.length ? (
          <>
            <CampaignPeopleList people={people} campaignId={c.id} currency={c.currency} />
            {people.total > people.rows.length && (
              <Link href={`/admin/campaigns/${c.id}/people`} className={`${ghostButton} mt-6`}>
                See all {whole(people.total)} people
              </Link>
            )}
          </>
        ) : (
          <p className="text-mute">No one has joined yet.</p>
        )}
      </Panel>

      {analytics && <AnalyticsPanel id={c.id} a={analytics} />}

      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <Panel title="Clips submitted per day" className="xl:col-span-8" action={<Link href={`/admin/clips?campaign=${c.id}&status=PENDING`}>Review clips</Link>}>
          <DailyColumns data={x.perDay} unit={["clip", "clips"]} />
        </Panel>
        <Panel title="Clips by platform" className="xl:col-span-4">
          <Bars
            rows={x.byPlatform.map((p) => ({ key: p.platform, label: platformInfo[p.platform as PlatformKey].label, value: p.clips, detail: `${compact(p.views)} views` }))}
            format={whole}
            empty="No clips yet."
          />
        </Panel>

        <section data-dm className="drule pt-5 xl:col-span-12" aria-label="Clips in this campaign">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div>
              <h2 className="wide text-[1.25rem] font-semibold leading-snug text-bone">Clips in this campaign</h2>
              <p className="mt-1 max-w-[68ch] text-[0.9375rem] leading-relaxed text-mute">
                Sync views reads the latest numbers from each platform; the pencil on a clip corrects one by hand. Tick clips to approve, reject or flag them together.
                {clips.total > clips.rows.length ? ` Showing the newest ${clips.rows.length} of ${whole(clips.total)}.` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href={`/admin/clips?campaign=${c.id}`} className="hit text-[0.9375rem] text-mute transition-colors hover:text-bone">
                All clips, with filters
              </Link>
              <SyncViewsButtons campaignId={c.id} />
            </div>
          </div>
          <ClipGrid rows={toClipRows(clips.rows)} showCampaign={false} />
          {clips.total > clips.rows.length && (
            <Link href={`/admin/clips?campaign=${c.id}`} className={`${ghostButton} mt-10`}>
              See all {whole(clips.total)} clips
            </Link>
          )}
          <Panel
            title="Add clips for a clipper"
            className="mt-14"
            hint="Submit on someone's behalf: a video they couldn't submit, one posted outside the site, or one the bot missed. Clipper limits and the account check don't apply here, but the same video can't be added twice."
          >
            <AddClipsForm campaignId={c.id} clippers={clippers} />
          </Panel>
        </section>

        <Panel title="Account applications waiting" className="xl:col-span-12" action={<Link href="/admin/applications">All applications</Link>}>
          {x.pendingAccounts.length ? (
            <Table head={["Clipper", "Account", ">Followers", "Niche and audience", "Applied", ">Decision"]}>
                  {x.pendingAccounts.map((p) => {
                    const u = p.application.user;
                    const short = (r: string[]) => r.length > 0;
                    const nicheOk = !short(c.allowedNiches) || (p.account.niche != null && c.allowedNiches.includes(p.account.niche));
                    const audOk = !short(c.allowedAudiences) || (p.account.audience != null && c.allowedAudiences.includes(p.account.audience));
                    const followOk = !c.minAccountFollowers || (p.account.followers ?? 0) >= c.minAccountFollowers;
                    return (
                      <tr key={p.id}>
                        <td>
                          <Link href={`/admin/users/${u.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                            <Avatar src={u.avatarUrl} name={u.globalName || u.username} size={28} />
                            {u.globalName || u.username}
                          </Link>
                        </td>
                        <td data-l="Account">
                          <a href={p.account.profileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-bone hover:text-signal">
                            <PlatformGlyph platform={p.account.platform as PlatformKey} /> @{p.account.handle}
                          </a>
                        </td>
                        <td data-l="Followers" className="text-right">
                          {p.account.followers != null ? compact(p.account.followers) : "Unknown"}
                          {!followOk && <span className="block text-[0.875rem] text-[#ff7a5c]">below minimum</span>}
                        </td>
                        <td data-l="Niche and audience" className="text-mute">
                          {nicheLabel(p.account.niche)}, {audienceLabel(p.account.audience)}
                          {(!nicheOk || !audOk) && <span className="block text-[0.875rem] text-[#ff7a5c]">outside campaign rules</span>}
                        </td>
                        <td data-l="Applied" className="whitespace-nowrap text-mute">{shortDate(p.createdAt)}</td>
                        <td>
                          <span className="flex gap-2 @min-[700px]:justify-end">
                            <ActionButton action={reviewApplicationAction} fields={{ id: p.id, decision: "APPROVED" }}>
                              Approve
                            </ActionButton>
                            <ActionButton action={reviewApplicationAction} fields={{ id: p.id, decision: "REJECTED" }} variant="danger">
                              Decline
                            </ActionButton>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
            </Table>
          ) : (
            <p className="text-mute">{c.requireAccounts ? "No accounts waiting for this campaign." : "This campaign doesn't need connected accounts."}</p>
          )}
        </Panel>

        <Panel title="Clippers in this campaign" className="xl:col-span-8">
          {x.leaders.length ? (
            <LongTable head={["Clipper", ">Approved clips", ">Approved views", ">Earned"]} first={50} more={`Show all ${whole(x.leaders.length)} clippers`}>
                  {x.leaders.map((l, i) => (
                    <tr key={l.userId}>
                      <td>
                        <Link href={`/admin/users/${l.userId}`} className="hit flex items-center gap-3 text-bone transition-colors hover:text-signal">
                          <span className={`w-5 text-right ${i < 3 ? "text-signal" : "text-dim"}`}>{i + 1}</span>
                          <Avatar src={l.avatarUrl} name={l.name} size={28} />
                          {l.name}
                        </Link>
                      </td>
                      <td data-l="Approved clips" className="text-right">
                        <Link href={`/admin/clips?campaign=${c.id}&user=${l.userId}`} className="hit transition-colors hover:text-signal">
                          {l.approved} of {l.clips}
                        </Link>
                      </td>
                      <td data-l="Views" className="text-right">{compact(l.approvedViews)}</td>
                      <td data-l="Earned" className="text-right text-bone">
                        {money(l.estimated, c.currency, { cents: true })}
                        {c.limits.maxPerCreator != null && l.estimated > c.limits.maxPerCreator && <span className="ml-2"><Pill tone="warn">over cap</Pill></span>}
                      </td>
                    </tr>
                  ))}
            </LongTable>
          ) : (
            <p className="text-mute">No clips yet.</p>
          )}
        </Panel>

        <Panel title="Settings" className="xl:col-span-4">
          <Link href={`/admin/campaigns/${c.id}/edit`} className="group relative mb-4 block aspect-[16/10] overflow-hidden rounded-[14px]">
            <CampaignArt name={c.brandName || c.name} imageUrl={c.imageUrl} sizes="(min-width: 1280px) 25vw, 100vw">
              <span className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-3 py-1.5 text-[0.9rem] text-bone backdrop-blur-md transition-colors group-hover:bg-signal group-hover:text-ink">
                {c.imageUrl ? "Change photo" : "Add a photo"}
              </span>
            </CampaignArt>
          </Link>
          <Requirements c={c} single />
          <dl className="text-[0.9375rem]">
            {[
              ["Max payout per clip", c.limits.maxPerVideo],
              ["Max payout per clipper", c.limits.maxPerCreator],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line py-3">
                <dt className="text-mute">{k}</dt>
                <dd className="text-bone">{typeof v === "number" ? money(v, c.currency, { cents: true }) : "No cap"}</dd>
              </div>
            ))}
          </dl>
          {c.internalNotes && <p className="mt-6 whitespace-pre-line border-l-2 border-line-2 pl-4 text-[0.9375rem] text-mute">{c.internalNotes}</p>}
          <div className="mt-7">
            <p className="flex items-center justify-between text-[0.9375rem] text-mute">
              Clients who can see it
              <Link href="/admin/clients" className="hit hover:text-bone">
                Manage
              </Link>
            </p>
            {clients.length ? (
              <ul className="mt-1">
                {clients.map((cl) => (
                  <li key={cl.id}>
                    <Link href={`/admin/clients/${cl.id}`} className="inline-flex min-h-11 items-center text-bone transition-colors hover:text-signal">
                      {cl.displayName || cl.username}
                    </Link>
                    {!cl.isActive && <span className="ml-2 text-[0.875rem] text-dim">switched off</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[0.9375rem] text-dim">None yet.</p>
            )}
          </div>
        </Panel>

        <Panel title="Every setting" className="xl:col-span-12" action={<Link href={`/admin/campaigns/${c.id}/edit`}>Edit</Link>}>
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
            {settingGroups(c).map((g) => (
              <section key={g.title}>
                <h3 className="text-[1.0313rem] font-medium text-bone">{g.title}</h3>
                <dl className="mt-3 divide-y divide-line text-[0.9375rem]">
                  {g.rows.map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 py-2">
                      <dt className="text-mute">{k}</dt>
                      <dd className={`min-w-0 text-right ${v == null ? "text-dim" : "text-bone"} break-words`}>{v ?? "Not set"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

const limit = (n: number | null | undefined, none = "No limit") => (n && n > 0 ? whole(n) : none);
const when = (d: Date | null | undefined) => (d ? `${new Date(d).toISOString().slice(0, 16).replace("T", " ")} UTC` : null);

/** Every stored setting of a campaign, grouped as the editor groups them. Empty means the bot's default. */
function settingGroups(c: NonNullable<Awaited<ReturnType<typeof adminCampaign>>>): { title: string; rows: [string, string | null][] }[] {
  return [
    {
      title: "Money",
      rows: [
        ["Budget", c.budget != null ? money(c.budget, c.currency) : "No cap"],
        ["Rate per 1,000 views", c.cpm != null ? money(c.cpm, c.currency, { cents: true }) : null],
        ["Bonus per approved clip", c.payPerApproved ? money(c.payPerApproved, c.currency, { cents: true }) : null],
        ["Currency", c.currency],
        ["Views goal", c.viewsGoal ? whole(c.viewsGoal) : null],
      ],
    },
    {
      title: "View rules",
      rows: [
        ["Minimum views per clip", limit(c.minViewsPerVideo, "No minimum")],
        ["Paid views per clip, at most", limit(c.maxViewsPerVideo, "No cap")],
        ["Minimum views per clipper", limit(c.minViewsPerCreator, "No minimum")],
        ["Paid views per clipper, at most", limit(c.maxViewsPerCreator, "No cap")],
        ["Minimum views for the campaign", limit(c.minViewsPerCampaign, "No minimum")],
        ["Views cap for the campaign", limit(c.maxViewsPerCampaign, "No cap")],
      ],
    },
    {
      title: "Limits",
      rows: [
        ["Clips per clipper", limit(c.maxSubmissionsPerUser)],
        ["Total clips", limit(c.maxTotalSubmissions)],
        ["Platforms", c.platforms.length ? c.platforms.map((p) => platformInfo[p as PlatformKey].short).join(", ") : "Any"],
        ["Hashtags", c.hashtags.length ? c.hashtags.join(" ") : null],
      ],
    },
    {
      title: "Accounts",
      rows: [
        ["Verified accounts needed", c.requireAccounts ? "Yes" : "No"],
        ["Approval", c.applicationMode === "MANUAL" ? "Staff review" : "Instant"],
        ["Max accounts per clipper", limit(c.maxAccountsPerCreator, "10 (default)")],
        ["Minimum followers", limit(c.minAccountFollowers, "No minimum")],
        ["Niches", c.allowedNiches.length ? c.allowedNiches.map(nicheLabel).join(", ") : "Any"],
        ["Audiences", c.allowedAudiences.length ? c.allowedAudiences.map(audienceLabel).join(", ") : "Any"],
      ],
    },
    {
      title: "Dates",
      rows: [
        ["Starts", when(c.startsAt)],
        ["Ends", when(c.endsAt)],
        ["Created", when(c.createdAt)],
        ["Last changed", when(c.updatedAt)],
        ["Ended", when(c.closedAt)],
        ["Archived", when(c.archivedAt)],
        ["Created by", c.createdBy],
      ],
    },
    {
      title: "Discord",
      rows: [
        ["Campaign role", c.discord.roleId],
        ["Campaign channel", c.discord.channelId],
        ["Submit channel", c.discord.submitChannelId],
        ["Log channel", c.discord.logChannelId],
        ["Channel category", c.discord.categoryId],
        ["Budget voice channel", c.discord.budgetVoiceChannelId],
      ],
    },
  ];
}
