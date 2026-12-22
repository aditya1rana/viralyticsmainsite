"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, ExternalLink, Pencil, RefreshCw, TriangleAlert } from "lucide-react";
import {
  accountDetailsAction,
  connectAccountAction,
  disconnectAccountAction,
  refreshAccountAction,
  renameAccountAction,
  verifyAccountAction,
} from "@/app/actions/clipper";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { CONNECTABLE, audienceLabel, connectInfo, isAudience, isNiche, nicheLabel, platformInfo, type ConnectableKey } from "@/lib/platforms";
import { AudiencePicker, NichePicker } from "./PagePickers";
import { compact } from "@/lib/format";
import { Result, Submit } from "./ui";

export type AccountView = {
  id: string;
  platform: ConnectableKey;
  handle: string;
  displayName: string | null;
  profileUrl: string;
  status: "PENDING" | "VERIFIED" | "DISCONNECTED";
  code: string;
  verifiedAt: string | null;
  followers: number | null;
  niche: string | null;
  audience: string | null;
};

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      className="group flex w-full items-center justify-between gap-4 border-y border-signal/50 py-4 text-left transition-colors hover:border-signal"
      aria-label={`Copy code ${code}`}
    >
      <span className="mono min-w-0 break-all text-[clamp(1.3rem,4vw,2rem)] font-medium tracking-[0.08em] text-bone">{code}</span>
      <span className="inline-flex items-center gap-1.5 text-[0.9375rem] text-signal">
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

function CheckBio({ accountId, label = "Check my bio" }: { accountId: string; label?: string }) {
  const [state, action] = useActionState(verifyAccountAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="accountId" value={accountId} />
      <Submit pendingText="Reading your bio">{label}</Submit>
      <Result state={state} />
    </form>
  );
}

/** What a platform's account needs before its bio can be checked. */
function BeforeYouStart({ platform }: { platform: ConnectableKey }) {
  return (
    <div className="mt-6">
      <p className="text-[0.9688rem] text-bone">Before you start on {platformInfo[platform].short}</p>
      <ul className="mt-2.5 space-y-2">
        {connectInfo[platform].before.map((t) => (
          <li key={t} className="flex gap-3 text-[0.9375rem] text-mute">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-signal" aria-hidden />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Where the code goes on this platform, then checking it. */
function BioSteps({ platform }: { platform: ConnectableKey }) {
  const { bio, tip } = connectInfo[platform];
  const steps = [...bio, "Come back here and tap Check my bio. The code works for 48 hours.", "Once it says Verified, you can delete the code from your bio."];
  return (
    <>
      <ol className="space-y-3 text-mute">
        {steps.map((t, i) => (
          <li key={t} className="flex gap-3">
            <span className="w-4 shrink-0 text-right tabular-nums text-signal">{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
      {tip && <p className="mt-4 border-l-2 border-line-2 pl-4 text-[0.9375rem] text-mute">{tip}</p>}
    </>
  );
}

function PlatformRadios({ platform, onPick }: { platform: ConnectableKey; onPick: (p: ConnectableKey) => void }) {
  return (
    <div role="radiogroup" aria-label="Platform" className="mt-6 grid grid-cols-4 border-b border-line">
      {CONNECTABLE.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={platform === p}
          onClick={() => onPick(p)}
          className={`relative flex h-[4.25rem] min-w-0 flex-col items-center justify-center gap-1.5 text-[0.875rem] transition-colors ${platform === p ? "text-bone" : "text-mute hover:text-bone"}`}
        >
          <PlatformGlyph platform={p} />
          <span className="max-w-full truncate">{platformInfo[p].short}</span>
          {platform === p && <motion.span layoutId="connect-platform" className="absolute inset-x-0 -bottom-px h-[2px] bg-signal" transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} aria-hidden />}
        </button>
      ))}
    </div>
  );
}

function PageDetails() {
  return (
    <div className="mt-7 space-y-6 border-t border-line pt-6">
      <div>
        <h3 className="text-[1.0625rem] font-medium text-bone">About this page</h3>
        <p className="mt-0.5 text-[0.9375rem] text-mute">Some campaigns only take certain niches or audiences. Followers are read from the profile, you don&apos;t need to type them.</p>
      </div>
      <NichePicker name="niche" />
      <AudiencePicker name="audience" />
    </div>
  );
}

/** Step 1: type a handle. Step 2: put the code in the bio and check it. */
export function ConnectFlow() {
  const [platform, setPlatform] = useState<ConnectableKey>("INSTAGRAM_REELS");
  const [state, action] = useActionState(connectAccountAction, null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const claim = state?.ok && state.data && state.data.accountId !== dismissed ? state.data : null;

  return (
    <div className="drule pt-5">
      <AnimatePresence mode="wait" initial={false}>
        {!claim ? (
          <motion.div
            key="claim"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <form action={action}>
              <h2 className="wide text-[1.25rem] font-semibold text-bone">Connect an account</h2>
              <p className="mt-1 text-[0.9375rem] text-mute">Type your handle and we&apos;ll give you a short code to put in your bio.</p>
              <input type="hidden" name="platform" value={platform} />
              <PlatformRadios platform={platform} onPick={setPlatform} />
              <label className="mt-6 block">
                <span className="mb-2 block text-[0.9375rem] text-mute">{platformInfo[platform].short} handle</span>
                <input name="handle" required autoComplete="off" spellCheck={false} placeholder={connectInfo[platform].example} autoCapitalize="none" className="field !h-12" />
              </label>
              <BeforeYouStart platform={platform} />
              <PageDetails />
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Submit pendingText="Getting your code">Get my code</Submit>
              </div>
              <Result state={state && !state.ok ? state : null} />
            </form>
          </motion.div>
        ) : (
          <motion.div
            key={claim.accountId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <p className="text-mute">Connecting @{claim.handle}</p>
            <h2 className="wide mt-1 text-[1.25rem] font-semibold text-bone">Put this code in your bio</h2>
            <div className="mt-4">
              <CopyCode code={claim.code} />
            </div>
            <div className="mt-5">
              <BioSteps platform={platform} />
            </div>
            <div className="mt-5 flex flex-wrap items-start gap-3">
              <CheckBio accountId={claim.accountId} />
              <button type="button" onClick={() => setDismissed(claim.accountId)} className="h-11 rounded-full px-4 text-[0.9375rem] text-mute hover:text-bone">
                Connect a different account
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// After verifying, the code can come out of the bio. Remind members for two weeks, until they say it's gone.
const REMIND_DAYS = 14;
const removedKey = (id: string) => `vx-code-removed:${id}`;
const removedListeners = new Set<() => void>();
const subscribeRemoved = (fn: () => void) => {
  removedListeners.add(fn);
  return () => removedListeners.delete(fn);
};

function RemoveCodeNotice({ a }: { a: AccountView }) {
  const removed = useSyncExternalStore(
    subscribeRemoved,
    () => localStorage.getItem(removedKey(a.id)) === "1",
    () => true,
  );
  const recent = a.verifiedAt && Date.now() - new Date(a.verifiedAt).getTime() < REMIND_DAYS * 86_400_000;
  if (removed || !recent) return null;
  return (
    <div role="alert" className="mt-5 border-l-2 border-ember py-0.5 pl-4">
      <p className="flex items-center gap-2 font-medium text-bone">
        <TriangleAlert className="h-4 w-4 shrink-0 text-ember" aria-hidden /> Remove the code from your bio
      </p>
      <p className="mt-1 text-[0.9375rem] text-mute">
        @{a.handle} is verified, so you can delete <span className="mono text-bone">{a.code}</span> from your {platformInfo[a.platform].short} bio now.
        The account stays connected.
      </p>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(removedKey(a.id), "1");
          removedListeners.forEach((fn) => fn());
        }}
        className="mt-1 inline-flex h-11 items-center gap-2 text-[0.9375rem] text-signal hover:text-ember"
      >
        <Check className="h-3.5 w-3.5" aria-hidden /> I removed it
      </button>
    </div>
  );
}

/** Niche and audience: shown as facts, edited in place. Opens by itself when either is missing. */
function AboutPage({ a }: { a: AccountView }) {
  const missing = !a.niche || !isNiche(a.niche) || !a.audience || !isAudience(a.audience);
  const [editing, setEditing] = useState(missing);
  const [state, action] = useActionState(async (prev: Awaited<ReturnType<typeof accountDetailsAction>> | null, form: FormData) => {
    const result = await accountDetailsAction(prev, form);
    if (result.ok) setEditing(false);
    return result;
  }, null);

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <span className="text-[0.9688rem] text-bone/85">
          {nicheLabel(a.niche)}, {audienceLabel(a.audience)} audience
        </span>
        <button type="button" onClick={() => setEditing(true)} className="inline-flex h-11 items-center gap-1.5 text-[0.9375rem] text-mute hover:text-bone">
          <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
        </button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-6 pb-2 pt-2">
      <input type="hidden" name="accountId" value={a.id} />
      {missing && <p className="border-l-2 border-flare pl-4 text-[0.9375rem] text-bone">Tell us about this page so it can join campaigns that ask for a niche or audience.</p>}
      <NichePicker name="niche" defaultValue={a.niche} />
      <AudiencePicker name="audience" defaultValue={a.audience} />
      <div className="flex flex-wrap items-center gap-2">
        <Submit pendingText="Saving">Save</Submit>
        {!missing && (
          <button type="button" onClick={() => setEditing(false)} className="h-11 rounded-full px-4 text-[0.9375rem] text-mute hover:text-bone">
            Cancel
          </button>
        )}
      </div>
      <Result state={state && !state.ok ? state : null} />
    </form>
  );
}

function SmallAction({ action, accountId, children, confirm, danger }: { action: typeof refreshAccountAction; accountId: string; children: React.ReactNode; confirm?: string; danger?: boolean }) {
  const [state, run] = useActionState(action, null);
  return (
    <form action={run} onSubmit={(e) => confirm && !window.confirm(confirm) && e.preventDefault()}>
      <input type="hidden" name="accountId" value={accountId} />
      <button type="submit" className={`inline-flex h-11 items-center gap-1.5 text-[0.9375rem] text-mute transition-colors ${danger ? "hover:text-[#ff8b70]" : "hover:text-bone"}`}>
        {children}
      </button>
      {state && !state.ok && <p className="mt-1 max-w-[16rem] text-[0.875rem] text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}

/**
 * For a username changed on the platform: the clipper puts this account's code in the new
 * username's bio and enters the new name. The account keeps its campaigns and clips.
 */
function ChangeUsername({ a }: { a: AccountView }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(renameAccountAction, null);
  const short = platformInfo[a.platform].short;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-1.5 text-[0.9375rem] text-mute transition-colors hover:text-bone">
        <Pencil className="h-3.5 w-3.5" aria-hidden /> Changed username?
      </button>
    );
  }
  return (
    <form action={action} className="mb-2 mt-3 w-full space-y-4 border-t border-line pt-4">
      <input type="hidden" name="accountId" value={a.id} />
      <div>
        <p className="font-medium text-bone">Changed your {short} username?</p>
        <p className="mt-1 text-[0.9375rem] text-mute">
          Clips are matched to your account by username, so clips from the new name won&apos;t go in until you update it here. The account keeps its campaigns and clips.
        </p>
      </div>
      <p className="text-[0.9375rem] text-bone">1. Put this code in your {short} bio again:</p>
      <CopyCode code={a.code} />
      <label className="block">
        <span className="text-[0.9375rem] text-bone">2. Your new username or profile link</span>
        <input
          name="handle"
          required
          autoComplete="off"
          spellCheck={false}
          placeholder={connectInfo[a.platform].example}
          className="field mt-2"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Submit pendingText="Reading your bio">Check and update</Submit>
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full px-4 text-[0.9375rem] text-mute hover:text-bone">
          Cancel
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

export function AccountCard({ a }: { a: AccountView }) {
  const verified = a.status === "VERIFIED";
  return (
    <li className="border-b border-line py-6 first:pt-0">
      <div className="flex items-start gap-3.5">
        <PlatformGlyph platform={a.platform} className="mt-1 h-6 w-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex max-w-full items-center gap-1.5 text-bone">
            <span className="wide truncate text-[1.1875rem] font-semibold transition-colors group-hover:text-signal">@{a.handle}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-dim group-hover:text-bone" aria-hidden />
          </a>
          <p className="mt-0.5 truncate text-[0.9375rem] text-dim">{a.displayName || platformInfo[a.platform].label}</p>
        </div>
        <StatusPill status={a.status} />
      </div>

      {verified ? (
        <>
          <RemoveCodeNotice a={a} />
          <div className="mt-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-[0.9rem] text-mute">
                Followers, read from the profile
              </p>
              <p className="display mt-1.5 text-[2rem] leading-none text-bone">{a.followers != null ? compact(a.followers) : "Hidden"}</p>
            </div>
            <SmallAction action={refreshAccountAction} accountId={a.id}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Refresh
            </SmallAction>
          </div>
          <div className="mt-2">
            <AboutPage a={a} />
          </div>
          <div className="flex flex-wrap items-start justify-between gap-x-4">
            <ChangeUsername key={a.handle} a={a} />
            <SmallAction action={disconnectAccountAction} accountId={a.id} confirm={`Disconnect @${a.handle}? It will leave any campaigns it's in.`} danger>
              Disconnect
            </SmallAction>
          </div>
        </>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-mute">Waiting for the code in your {platformInfo[a.platform].short} bio.</p>
          <CopyCode code={a.code} />
          <details className="group border-b border-line pb-1">
            <summary className="flex min-h-11 cursor-pointer list-none items-center text-[0.9688rem] text-bone marker:hidden">
              How to add the code on {platformInfo[a.platform].short}
              <span className="ml-1.5 inline-block text-dim transition-transform group-open:rotate-90" aria-hidden>
                ›
              </span>
            </summary>
            <div className="pb-4 pt-2">
              <BioSteps platform={a.platform} />
            </div>
          </details>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <CheckBio accountId={a.id} />
            <SmallAction action={disconnectAccountAction} accountId={a.id} confirm={`Cancel connecting @${a.handle}?`} danger>
              Cancel
            </SmallAction>
          </div>
        </div>
      )}
    </li>
  );
}
