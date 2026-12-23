import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { botMember } from "@/lib/server/bot";
import { saveMemberAction } from "@/app/actions/bot";
import { PageTitle, Panel, Stat, Stats } from "@/components/app/Shell";
import { ghostButton } from "@/components/app/Cards";
import { LongList } from "@/components/app/LongTable";
import { CaseRow, PersonRow } from "@/components/app/Rows";
import { Field } from "@/components/admin/CampaignQuickEdit";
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
      <PageTitle
        title={name}
        back={{ href: "/admin/members", label: "Members" }}
        sub={
          <span className="flex items-start gap-3">
            <Avatar src={m.user.avatarUrl} name={name} size={44} />
            <span>
              @{m.user.username} <StatusPill status={m.verificationStatus} />
              <span className="block">
                Joined {shortDate(m.createdAt)}
                {m.hasLeft && m.leftAt ? `, left ${shortDate(m.leftAt)}` : ""}. Discord account made {shortDate(m.user.accountCreatedAt)}.
              </span>
            </span>
          </span>
        }
        action={
          <Link href={`/admin/users/${m.userId}`} className={ghostButton}>
            Clips and earnings
          </Link>
        }
      />
      <Stats className="grid-cols-2 lg:grid-cols-4">
        <Stat label="Level" value={whole(m.level)} hint={`${compact(m.totalXp)} XP`} />
        <Stat label="Messages" value={compact(m.messageCount)} hint={m.lastXpGainAt ? `last XP ${ago(m.lastXpGainAt)}` : undefined} />
        <Stat label="Invites" value={whole(m.totalInvites + m.bonusInvites)} hint={`${m.fakeInvites} fake, ${m.leftInvites} left`} />
        <Stat label="Clips" value={whole(m.totalSubmissions)} hint={`${m.approvedSubmissions} approved, ${m.rejectedSubmissions} rejected`} />
      </Stats>

      <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <Panel title="Correct this member" hint="The same fields the bot dashboard lets staff fix. Changing verification here doesn't change their Discord roles." className="xl:col-span-5">
          <ActionForm action={saveMemberAction} hidden={{ userId: m.userId }}>
            <div className="fgrid grid-cols-2 gap-x-4 sm:gap-x-6">
              <Field label="Verification" className="col-span-2">
                <select name="verificationStatus" defaultValue={m.verificationStatus} className="field">
                  {["UNVERIFIED", "PENDING", "VERIFIED", "DENIED", "SUSPENDED"].map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0) + s.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </Field>
              {(
                [
                  ["totalInvites", "Invites", m.totalInvites],
                  ["bonusInvites", "Bonus invites", m.bonusInvites],
                  ["fakeInvites", "Fake invites", m.fakeInvites],
                  ["leftInvites", "Invites who left", m.leftInvites],
                ] as const
              ).map(([k, l, v]) => (
                <Field key={k} label={l}>
                  <input name={k} inputMode="numeric" defaultValue={v} className="field" />
                </Field>
              ))}
            </div>
          </ActionForm>
        </Panel>

        <Panel title={`People they invited (${whole(invited.length)})`} className="xl:col-span-7">
          {invited.length ? (
            <LongList first={50} more={`Show all ${whole(invited.length)}`}>
              {invited.map((i) => (
                <PersonRow
                  key={i.id}
                  href={`/admin/members/${i.invitee.id}`}
                  src={i.invitee.avatarUrl}
                  name={i.invitee.globalName || i.invitee.username}
                  sub={`Joined ${ago(i.joinedAt)}`}
                  end={<StatusPill status={i.status === "VALID" ? "APPROVED" : i.status} />}
                />
              ))}
            </LongList>
          ) : (
            <p className="text-mute">No tracked invites.</p>
          )}
        </Panel>

        <Panel title="Moderation history" className="xl:col-span-12">
          {cases.length ? (
            <ul data-dm className="dm-list">
              {cases.map((c) => (
                <CaseRow key={c.id} n={c.caseNumber} action={c.action} reason={c.reason} by={c.moderator.globalName || c.moderator.username} when={ago(c.createdAt)} />
              ))}
            </ul>
          ) : (
            <p className="text-mute">No warnings, mutes or bans.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
