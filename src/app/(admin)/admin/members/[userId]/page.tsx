import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { botMember } from "@/lib/server/bot";
import { saveMemberAction } from "@/app/actions/bot";
import { PageTitle, Panel, Stat } from "@/components/app/Shell";
import { ActionForm } from "@/components/admin/SettingsForms";
import { Avatar, StatusPill } from "@/components/earn/bits";
import { ago, compact, shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Member" };

export default async function Member({ params }: PageProps<"/admin/members/[userId]">) {
  await requireAdmin();
  const { userId } = await params;
  const data = await botMember(userId);
  if (!data) notFound();
  const { m, invited, cases } = data;
  const name = m.user.globalName || m.user.username;
  return (
    <>
      <Link href="/admin/members" className="mb-4 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Members
      </Link>
      <PageTitle
        title={name}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <Avatar src={m.user.avatarUrl} name={name} size={24} />@{m.user.username}, joined {shortDate(m.createdAt)}
            {m.hasLeft && m.leftAt ? `, left ${shortDate(m.leftAt)}` : ""}. Discord account made {shortDate(m.user.accountCreatedAt)}.
            <StatusPill status={m.verificationStatus} />
          </span>
        }
        action={
          <Link href={`/admin/users/${m.userId}`} className="inline-flex h-11 items-center rounded-full border border-line-2 px-5 text-[0.9375rem] text-bone hover:border-bone/40">
            Clips and earnings
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Level" value={whole(m.level)} hint={`${compact(m.totalXp)} XP`} />
        <Stat label="Messages" value={compact(m.messageCount)} hint={m.lastXpGainAt ? `last XP ${ago(m.lastXpGainAt)}` : undefined} />
        <Stat label="Invites" value={whole(m.totalInvites + m.bonusInvites)} hint={`${m.fakeInvites} fake, ${m.leftInvites} left`} />
        <Stat label="Clips" value={whole(m.totalSubmissions)} hint={`${m.approvedSubmissions} approved, ${m.rejectedSubmissions} rejected`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel title="Correct this member" className="xl:col-span-5">
          <p className="mb-4 text-[0.875rem] text-mute">The same fields the bot dashboard lets staff fix. Changing verification here doesn&apos;t change their Discord roles.</p>
          <ActionForm action={saveMemberAction} hidden={{ userId: m.userId }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="label mb-1.5 block text-mute">Verification</span>
                <select name="verificationStatus" defaultValue={m.verificationStatus} className="field">
                  {["UNVERIFIED", "PENDING", "VERIFIED", "DENIED", "SUSPENDED"].map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0) + s.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
              {(
                [
                  ["totalInvites", "Invites", m.totalInvites],
                  ["bonusInvites", "Bonus invites", m.bonusInvites],
                  ["fakeInvites", "Fake invites", m.fakeInvites],
                  ["leftInvites", "Invites who left", m.leftInvites],
                ] as const
              ).map(([k, l, v]) => (
                <label key={k} className="block">
                  <span className="label mb-1.5 block text-mute">{l}</span>
                  <input name={k} inputMode="numeric" defaultValue={v} className="field" />
                </label>
              ))}
            </div>
          </ActionForm>
        </Panel>

        <Panel title={`People they invited (${invited.length})`} className="xl:col-span-7" pad={false}>
          {invited.length ? (
            <ul className="divide-y divide-line">
              {invited.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-5 py-2.5">
                  <Avatar src={i.invitee.avatarUrl} name={i.invitee.globalName || i.invitee.username} size={26} />
                  <Link href={`/admin/members/${i.invitee.id}`} className="min-w-0 flex-1 truncate text-[0.9375rem] text-bone hover:text-signal">
                    {i.invitee.globalName || i.invitee.username}
                  </Link>
                  <StatusPill status={i.status === "VALID" ? "APPROVED" : i.status} />
                  <span className="text-[0.8rem] text-dim">{ago(i.joinedAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-mute">No tracked invites.</p>
          )}
        </Panel>

        <Panel title="Moderation history" className="xl:col-span-12" pad={false}>
          {cases.length ? (
            <ul className="divide-y divide-line">
              {cases.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[0.9375rem]">
                  <span className="tabular-nums text-dim">#{c.caseNumber}</span>
                  <span className="text-bone">{c.action.charAt(0) + c.action.slice(1).toLowerCase()}</span>
                  <span className="min-w-0 flex-1 truncate text-mute">{c.reason ?? "No reason given"}</span>
                  <span className="text-[0.8rem] text-dim">
                    by {c.moderator.globalName || c.moderator.username}, {ago(c.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-mute">No warnings, mutes or bans.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
