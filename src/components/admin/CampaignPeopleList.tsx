import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { addAccountToCampaignAction, letBackInAction, removeFromCampaignAction, reviewApplicationAction } from "@/app/actions/admin";
import type { CampaignPeople, CampaignPerson, PersonAccount, PersonState } from "@/lib/server/campaignPeople";
import { Handle, Who } from "@/components/app/Rows";
import { Pill } from "@/components/earn/bits";
import { ActionButton } from "./ActionButton";
import { RejectWithReason } from "./RejectWithReason";
import { audienceLabel, nicheLabel } from "@/lib/platforms";
import { compact, money, shortDate, whole } from "@/lib/format";

const STATE: Record<PersonState, { label: string; tone: "live" | "warn" | "bad" | "quiet" }> = {
  in: { label: "In", tone: "live" },
  waiting: { label: "Waiting for approval", tone: "warn" },
  declined: { label: "Declined", tone: "bad" },
  removed: { label: "Removed", tone: "quiet" },
};
const ACCOUNT = { APPROVED: { label: "Approved", tone: "live" }, PENDING: { label: "Waiting", tone: "warn" }, REJECTED: { label: "Declined", tone: "bad" } } as const;

type Context = Pick<CampaignPeople, "requireAccounts"> & { campaignId: string; currency: string };

const followers = (n: number | null) => (n != null ? `${compact(n)} followers` : "Followers unknown");

/** One account in the campaign, with the decision staff can make on it. */
function Account({ a, locked }: { a: PersonAccount; locked: boolean }) {
  const st = ACCOUNT[a.status];
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <div className="min-w-0">
        <Handle href={a.profileUrl} platform={a.platform} handle={a.handle} />
        <p className="mt-0.5 text-[0.875rem] text-dim">
          {followers(a.followers)}, {a.niche || a.audience ? `${nicheLabel(a.niche)}, ${audienceLabel(a.audience)}` : "niche and audience not set"}
        </p>
        {/* A warning while it's still to decide; just a fact once staff approved it anyway. */}
        {a.problem && <p className={`mt-0.5 text-[0.875rem] ${a.status === "APPROVED" ? "text-dim" : "text-[#ff9a80]"}`}>{a.problem}</p>}
      </div>
      {!locked && <Pill tone={st.tone}>{st.label}</Pill>}
      {!locked && (
        <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1 sm:justify-end">
          {a.status !== "APPROVED" && (
            <ActionButton action={reviewApplicationAction} fields={{ id: a.linkId, decision: "APPROVED" }} variant={a.status === "PENDING" ? "primary" : "ghost"}>
              Approve
            </ActionButton>
          )}
          {a.status !== "REJECTED" && (
            <RejectWithReason
              action={reviewApplicationAction}
              fields={{ id: a.linkId, decision: "REJECTED" }}
              label={a.status === "PENDING" ? "Decline" : "Revoke"}
              placeholder={a.status === "PENDING" ? "Why this account isn't accepted. The clipper sees this" : "Why this account is taken out. The clipper sees this"}
            />
          )}
        </div>
      )}
    </li>
  );
}

/** The accounts they've connected that aren't in the campaign; staff can put one in without an application. */
function OtherAccounts({ p, c }: { p: CampaignPerson; c: Context }) {
  const canAdd = c.requireAccounts && p.state !== "removed";
  const list = (
    <ul className="divide-y divide-line">
      {p.others.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <div className="min-w-0">
            <Handle href={a.profileUrl} platform={a.platform} handle={a.handle} />
            <p className="mt-0.5 text-[0.875rem] text-dim">
              {followers(a.followers)}
              {c.requireAccounts && a.problem && <span className="text-[#ff9a80]">, {a.problem}</span>}
            </p>
          </div>
          {canAdd && a.fits && (
            <ActionButton action={addAccountToCampaignAction} fields={{ campaignId: c.campaignId, accountId: a.id }}>
              Add to campaign
            </ActionButton>
          )}
        </li>
      ))}
    </ul>
  );
  // A campaign without account approval has no accounts of its own to list, so these are the ones to see.
  if (!c.requireAccounts) return list;
  return (
    <details className="group/more">
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 text-[0.9375rem] text-mute transition-colors hover:text-bone [&::-webkit-details-marker]:hidden">
        {whole(p.others.length)} more connected {p.others.length === 1 ? "account" : "accounts"}, not in this campaign
        <ChevronDown className="h-4 w-4 transition-transform duration-300 ease-[var(--ease-out-expo)] group-open/more:rotate-180" aria-hidden />
      </summary>
      {list}
    </details>
  );
}

/** What staff last decided about them here, in one line, with the reason the clipper was given. */
function Decision({ p }: { p: CampaignPerson }) {
  const verb = p.state === "removed" ? "Removed" : "Last reviewed";
  return (
    <>
      {p.reviewedAt && (
        <p className="mt-1 text-[0.875rem] text-dim">
          {verb} by {p.reviewer ?? "staff"}, {shortDate(p.reviewedAt)}
        </p>
      )}
      {p.note && <p className="mt-2.5 max-w-[46ch] whitespace-pre-line break-words border-l-2 border-[#ff7a5c] pl-3 text-[0.9375rem] leading-snug text-bone/85">Reason given: {p.note}</p>}
    </>
  );
}

function Person({ p, c }: { p: CampaignPerson; c: Context }) {
  const st = STATE[p.state];
  const cash = (n: number) => money(n, c.currency, { cents: true });
  const numbers = [
    { l: "Clips", v: whole(p.clips), note: p.clips ? `${whole(p.approved)} approved${p.pending ? `, ${whole(p.pending)} to review` : ""}${p.rejected ? `, ${whole(p.rejected)} rejected` : ""}` : null },
    { l: "Approved views", v: compact(p.approvedViews), note: p.views > p.approvedViews ? `${compact(p.views)} on all clips` : null },
    { l: "Earned", v: cash(p.estimated), note: p.paid ? `${cash(p.paid)} paid` : null },
  ];
  const since = p.applied ? (p.state === "waiting" || p.state === "declined" ? "Applied" : "Joined") : "First clip";
  return (
    <li className="grid gap-x-10 gap-y-5 border-b border-line py-7 last:border-b-0 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <div className="min-w-0">
        <Who href={`/admin/users/${p.id}`} src={p.avatarUrl} name={p.name} sub={`@${p.username}`} size={44} />
        <p className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.9rem] text-mute">
          <Pill tone={st.tone}>{st.label}</Pill>
          <span>
            {since} {shortDate(p.since)}
          </span>
          {p.leftServer && <span className="text-[#ff9a80]">Left the server</span>}
        </p>
        <Decision p={p} />
        <div className="mt-4 hidden lg:block">
          <Access p={p} c={c} />
        </div>
      </div>

      <div className="min-w-0">
        <dl className="grid grid-cols-3 gap-4">
          {numbers.map((n) => (
            <div key={n.l} className="min-w-0">
              <dt className="text-[0.875rem] text-mute">{n.l}</dt>
              <dd className="mt-0.5 text-[1.1875rem] font-medium tabular-nums text-bone">{n.v}</dd>
              {n.note && <dd className="mt-0.5 text-[0.8125rem] leading-snug text-dim">{n.note}</dd>}
            </div>
          ))}
        </dl>
        <div className="mt-4 border-t border-line">
          {p.accounts.length > 0 && (
            <ul className="divide-y divide-line">
              {p.accounts.map((a) => (
                <Account key={a.linkId} a={a} locked={p.state === "removed"} />
              ))}
            </ul>
          )}
          {p.others.length > 0 && (
            <div className={p.accounts.length ? "border-t border-line" : ""}>
              <OtherAccounts p={p} c={c} />
            </div>
          )}
          {!p.accounts.length && !p.others.length && <p className="py-3 text-[0.9375rem] text-dim">No connected accounts.</p>}
        </div>
      </div>

      {/* On a phone the way out sits after everything it's based on. */}
      <div className="lg:hidden">
        <Access p={p} c={c} />
      </div>
    </li>
  );
}

/** Their clips here, and taking them out of the campaign or letting them back in. */
function Access({ p, c }: { p: CampaignPerson; c: Context }) {
  const fields = { campaignId: c.campaignId, userId: p.id };
  return (
    <div className="flex flex-wrap items-start gap-2">
      {p.state === "removed" ? (
        <ActionButton action={letBackInAction} fields={fields} variant="light">
          Let back in
        </ActionButton>
      ) : (
        <RejectWithReason action={removeFromCampaignAction} fields={fields} label="Remove from campaign" placeholder="Why they're removed (optional). The clipper sees this" />
      )}
      {p.clips > 0 && (
        <Link href={`/admin/clips?campaign=${c.campaignId}&user=${p.id}`} className="inline-flex h-9 items-center rounded-full border border-line-2 px-4 text-[0.9rem] text-bone transition-colors hover:border-bone/40 pointer-coarse:h-11">
          See clips
        </Link>
      )}
    </div>
  );
}

/** People in a campaign, one open row each: who they are, their accounts and numbers here, and what staff can change. */
export function CampaignPeopleList({ people, campaignId, currency }: { people: CampaignPeople; campaignId: string; currency: string }) {
  const c: Context = { campaignId, currency, requireAccounts: people.requireAccounts };
  return (
    <ul data-dm className="dm-list">
      {people.rows.map((p) => (
        <Person key={p.id} p={p} c={c} />
      ))}
    </ul>
  );
}
