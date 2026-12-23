"use client";

import { useState, useSyncExternalStore } from "react";
import { saveCampaignAction } from "@/app/actions/admin";
import { useKeptForm } from "@/components/app/ui";
import { PlatformGlyph } from "@/components/earn/bits";
import { NICHES, PLATFORMS, audienceRuleOptions, platformInfo } from "@/lib/platforms";
import { Field as Labelled } from "./CampaignQuickEdit";
import { Choice, Switch } from "./Choice";
import { PayCapField } from "./PayCapField";
import { SaveBar } from "./SaveBar";
import { StatusPicker } from "./StatusPicker";

export type CampaignFormValues = {
  id?: string;
  name?: string;
  brandName?: string | null;
  description?: string | null;
  status?: string;
  platforms?: string[];
  hashtags?: string[];
  guidelines?: string | null;
  instructions?: string | null;
  rules?: string | null;
  internalNotes?: string | null;
  budget?: number | null;
  cpm?: number | null;
  payPerApproved?: number | null;
  currency?: string;
  viewsGoal?: number | null;
  maxSubmissionsPerUser?: number | null;
  maxTotalSubmissions?: number | null;
  requireAccounts?: boolean;
  analyticsRequired?: boolean;
  applicationMode?: string;
  maxAccountsPerCreator?: number | null;
  minAccountFollowers?: number | null;
  allowedNiches?: string[];
  allowedAudiences?: string[];
  minViewsPerVideo?: number;
  maxViewsPerVideo?: number;
  minViewsPerCreator?: number;
  maxViewsPerCreator?: number;
  minViewsPerCampaign?: number;
  maxViewsPerCampaign?: number;
  discord?: Partial<Record<"roleId" | "channelId" | "submitChannelId" | "logChannelId" | "categoryId" | "budgetVoiceChannelId", string | null>>;
  startsAt?: string | null;
  endsAt?: string | null;
};

const DISCORD_FIELDS = [
  ["roleId", "Campaign role"],
  ["channelId", "Campaign channel"],
  ["submitChannelId", "Submit channel"],
  ["logChannelId", "Log channel"],
  ["categoryId", "Channel category"],
  ["budgetVoiceChannelId", "Budget voice channel"],
] as const;

const noop = () => () => {};

/** An ISO time as a datetime-local value in this browser's time zone. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/**
 * A date and time in the admin's own time zone. The visible field shows and takes local time; the
 * hidden one sends the same moment to the server in UTC, so 5:30 pm typed in India is 5:30 pm there.
 */
function LocalDateTime({ name, initial }: { name: string; initial?: string | null }) {
  const [iso, setIso] = useState(initial ?? "");
  // The server doesn't know the admin's time zone, so the field fills in once the browser takes over.
  const shown = useSyncExternalStore(noop, () => (iso ? toLocalInput(iso) : ""), () => "");
  return (
    <>
      <input type="datetime-local" value={shown} onChange={(e) => setIso(e.target.value ? new Date(e.target.value).toISOString() : "")} className="field" />
      <input type="hidden" name={name} value={iso} />
    </>
  );
}

/** `wide` takes the whole group; `long` needs a full row on phones, where short answers sit two to a row. */
function Field({ label, hint, children, wide, long }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean; long?: boolean }) {
  return (
    <Labelled label={label} hint={hint} className={wide ? "col-span-2" : long ? "col-span-2 sm:col-span-1" : ""}>
      {children}
    </Labelled>
  );
}

function Group({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <fieldset data-dm className="drule grid gap-x-14 gap-y-6 pb-12 pt-6 lg:grid-cols-12">
      <legend className="sr-only">{title}</legend>
      <div className="lg:col-span-4">
        <h2 className="wide text-[1.25rem] font-semibold leading-snug text-bone">{title}</h2>
        {sub && <p className="mt-1.5 max-w-[46ch] text-[0.9375rem] leading-relaxed text-mute">{sub}</p>}
      </div>
      <div className="fgrid grid-cols-2 gap-x-4 sm:gap-x-6 lg:col-span-8">{children}</div>
    </fieldset>
  );
}

/** A labelled set of choices across the whole group. */
function Choices({ label, name, options, initial }: { label: string; name: string; options: readonly (readonly [string, React.ReactNode])[]; initial: string[] }) {
  return (
    <div role="group" aria-label={label} className="col-span-2">
      <span className="mb-3 block text-[0.9375rem] text-mute">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map(([k, v]) => (
          <Choice key={k} name={name} value={k} on={initial.includes(k)}>
            {v}
          </Choice>
        ))}
      </div>
    </div>
  );
}

export function CampaignForm({ initial = {} }: { initial?: CampaignFormValues }) {
  const { state, pending, form } = useKeptForm(saveCampaignAction);
  const [requireAccounts, setRequireAccounts] = useState(initial.requireAccounts ?? false);
  const v = (x: number | null | undefined) => (x == null || x === 0 ? "" : String(x));

  return (
    <form {...form}>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}

      <Group title="Basics" sub="What clippers see first on the campaign board.">
        <Field label="Campaign name" wide>
          <input name="name" required maxLength={90} defaultValue={initial.name} className="field" />
        </Field>
        <Field label="Brand or creator" long>
          <input name="brandName" defaultValue={initial.brandName ?? ""} className="field" />
        </Field>
        <StatusPicker status={initial.status ?? "DRAFT"} analyticsRequired={initial.analyticsRequired ?? false} hint="Drafts are hidden. Live campaigns take clips." className="col-span-2 sm:col-span-1" />
        <Field label="The brief" wide>
          <textarea name="description" rows={4} defaultValue={initial.description ?? ""} className="field" />
        </Field>
        <Choices
          label="Platforms (none selected means any)"
          name="platforms"
          initial={initial.platforms ?? []}
          options={PLATFORMS.map((p) => [
            p,
            <>
              <PlatformGlyph key={p} platform={p} className="h-4 w-4" />
              {platformInfo[p].short}
            </>,
          ])}
        />
      </Group>

      <Group title="Money" sub="Budget left on the board is approved views times the rate, capped at the budget.">
        <Field label="Budget" hint="Total the campaign can pay out.">
          <input name="contractValue" inputMode="decimal" defaultValue={v(initial.budget)} placeholder="5000" className="field" />
        </Field>
        <Field label="Rate per 1,000 views">
          <input name="cpmRate" inputMode="decimal" defaultValue={v(initial.cpm)} placeholder="1.50" className="field" />
        </Field>
        <Field label="Bonus per approved clip" hint="Optional flat amount.">
          <input name="payPerApproved" inputMode="decimal" defaultValue={v(initial.payPerApproved)} className="field" />
        </Field>
        <Field label="Currency">
          <input name="currency" maxLength={3} defaultValue={initial.currency ?? "USD"} className="field uppercase" />
        </Field>
        <Field label="Views goal" hint="Used for progress when there's no budget.">
          <input name="viewsGoal" inputMode="numeric" defaultValue={v(initial.viewsGoal)} className="field" />
        </Field>
      </Group>

      <Group title="Brief details" sub="Shown on the campaign page. One rule per line. Links in the brief, content guidelines and rules (content folders, examples) only show to clippers in the campaign.">
        <Field label="How to post" hint="Account setup and posting steps. Links here, such as a logo for the profile picture, are shown to everyone." wide>
          <textarea name="instructions" rows={3} defaultValue={initial.instructions ?? ""} className="field" />
        </Field>
        <Field label="Content guidelines" wide>
          <textarea name="guidelines" rows={3} defaultValue={initial.guidelines ?? ""} className="field" />
        </Field>
        <Field label="Rules" wide>
          <textarea name="rules" rows={4} defaultValue={initial.rules ?? ""} className="field" />
        </Field>
        <Field label="Hashtags" hint="Separate with spaces or commas." wide>
          <input name="hashtags" defaultValue={initial.hashtags?.join(" ") ?? ""} className="field" />
        </Field>
      </Group>

      <Group title="Who can take part" sub="Connected-account rules match the ones the bot uses in Discord.">
        <Switch name="requireAccounts" checked={requireAccounts} onChange={setRequireAccounts} className="col-span-2">
          Clippers must join with verified accounts
        </Switch>
        {/* Kept in the form while hidden so saved rules survive switching the requirement off and on. */}
        <div className={requireAccounts ? "contents" : "hidden"}>
            <Field label="Approval" long>
              <select name="applicationMode" defaultValue={initial.applicationMode ?? "AUTO"} className="field">
                <option value="AUTO">Approve eligible accounts instantly</option>
                <option value="MANUAL">Staff review each account</option>
              </select>
            </Field>
            <Field label="Max accounts per clipper">
              <input name="maxAccountsPerCreator" inputMode="numeric" defaultValue={v(initial.maxAccountsPerCreator)} className="field" />
            </Field>
            <Field label="Minimum followers">
              <input name="minAccountFollowers" inputMode="numeric" defaultValue={v(initial.minAccountFollowers)} className="field" />
            </Field>
            <Choices label="Allowed niches (none means any)" name="allowedNiches" options={NICHES.filter(([k]) => k !== "UNKNOWN")} initial={initial.allowedNiches ?? []} />
            <Choices label="Allowed audiences (none means any)" name="allowedAudiences" options={audienceRuleOptions(initial.allowedAudiences ?? [])} initial={initial.allowedAudiences ?? []} />
        </div>
      </Group>

      <Group title="View rules" sub="The same rules the bot uses to work out pay. Leave a box empty, or put 0, for no limit. You can type 5k or 1.5m.">
        <Field label="Minimum views per clip" hint="Clips below this earn nothing.">
          <input name="minViewsPerVideo" inputMode="numeric" defaultValue={v(initial.minViewsPerVideo)} placeholder="No minimum" className="field" />
        </Field>
        <Field label="Paid views per clip, at most" hint="Views past this aren't paid.">
          <input name="maxViewsPerVideo" inputMode="numeric" defaultValue={v(initial.maxViewsPerVideo)} placeholder="No cap" className="field" />
        </Field>
        <PayCapField viewsName="maxViewsPerVideo" withBonus label="Most one clip can earn" hint="Fills in the paid views per clip for you." currency={initial.currency ?? "USD"} />
        <PayCapField viewsName="maxViewsPerCreator" withBonus={false} label="Most one clipper can earn" hint="Fills in the paid views per clipper for you." currency={initial.currency ?? "USD"} />
        <Field label="Minimum views per clipper" hint="A clipper's approved views in total must reach this to be paid.">
          <input name="minViewsPerCreator" inputMode="numeric" defaultValue={v(initial.minViewsPerCreator)} placeholder="No minimum" className="field" />
        </Field>
        <Field label="Paid views per clipper, at most" hint="Caps what one clipper can earn here.">
          <input name="maxViewsPerCreator" inputMode="numeric" defaultValue={v(initial.maxViewsPerCreator)} placeholder="No cap" className="field" />
        </Field>
        <Field label="Minimum views for the campaign" hint="Stored for the bot; not used in pay yet.">
          <input name="minViewsPerCampaign" inputMode="numeric" defaultValue={v(initial.minViewsPerCampaign)} placeholder="No minimum" className="field" />
        </Field>
        <Field label="Views cap for the campaign" hint="Stored for the bot; not used in pay yet.">
          <input name="maxViewsPerCampaign" inputMode="numeric" defaultValue={v(initial.maxViewsPerCampaign)} placeholder="No cap" className="field" />
        </Field>
      </Group>

      <Group title="Limits and dates">
        <Field label="Clips per clipper">
          <input name="maxSubmissionsPerUser" inputMode="numeric" defaultValue={v(initial.maxSubmissionsPerUser)} placeholder="No limit" className="field" />
        </Field>
        <Field label="Total clips">
          <input name="maxTotalSubmissions" inputMode="numeric" defaultValue={v(initial.maxTotalSubmissions)} placeholder="No limit" className="field" />
        </Field>
        <Field label="Starts" long hint="Your local time. Leave empty to start as soon as it's live.">
          <LocalDateTime name="startsAt" initial={initial.startsAt} />
        </Field>
        <Field label="Ends" long hint="Your local time. Leave empty for no end date.">
          <LocalDateTime name="endsAt" initial={initial.endsAt} />
        </Field>
        <Field label="Staff notes" hint="Never shown to clippers." wide>
          <textarea name="internalNotes" rows={2} defaultValue={initial.internalNotes ?? ""} className="field" />
        </Field>
      </Group>

      <Group title="Discord" sub="Ids the bot uses for this campaign. Campaigns made with the bot fill these in; leave them as they are unless you've moved a channel or role.">
        {DISCORD_FIELDS.map(([k, l]) => (
          <Field key={k} label={l} long>
            <input name={k} inputMode="numeric" defaultValue={initial.discord?.[k] ?? ""} placeholder="Not set" className="field font-mono" />
          </Field>
        ))}
      </Group>

      <SaveBar pending={pending} label={initial.id ? "Save changes" : "Create campaign"} state={state} />
    </form>
  );
}
