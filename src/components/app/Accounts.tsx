"use client";

import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, ExternalLink, RefreshCw } from "lucide-react";
import {
  accountDetailsAction,
  connectAccountAction,
  disconnectAccountAction,
  refreshAccountAction,
  verifyAccountAction,
} from "@/app/actions/clipper";
import { PlatformGlyph, StatusPill } from "@/components/earn/bits";
import { AUDIENCES, CONNECTABLE, NICHES, connectInfo, platformInfo, type ConnectableKey } from "@/lib/platforms";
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
      className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-signal/40 bg-signal/[0.07] px-5 py-4 text-left transition-colors hover:bg-signal/[0.11]"
      aria-label={`Copy code ${code}`}
    >
      <span className="mono min-w-0 break-all text-[clamp(1.3rem,4vw,2rem)] font-medium tracking-[0.08em] text-bone">{code}</span>
      <span className="label inline-flex items-center gap-1.5 text-signal">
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

/** Step 1: type a handle. Step 2: put the code in the bio and check it. */
export function ConnectFlow() {
  const [platform, setPlatform] = useState<ConnectableKey>("INSTAGRAM_REELS");
  const [state, action] = useActionState(connectAccountAction, null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const claim = state?.ok && state.data && state.data.accountId !== dismissed ? state.data : null;

  return (
    <div className="rounded-[18px] border border-line bg-panel p-5 sm:p-6">
      <AnimatePresence mode="wait" initial={false}>
        {!claim ? (
          <motion.form
            key="claim"
            action={action}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <h2 className="wide text-lg font-semibold text-bone">Connect an account</h2>
            <p className="mt-1 text-[0.9375rem] text-mute">Type your handle and we&apos;ll give you a short code to put in your bio.</p>
            <input type="hidden" name="platform" value={platform} />
            <div role="radiogroup" aria-label="Platform" className="mt-5 grid grid-cols-3 gap-2">
              {CONNECTABLE.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={platform === p}
                  onClick={() => setPlatform(p)}
                  className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-[0.9375rem] transition-colors ${
                    platform === p ? "border-signal bg-signal/[0.08] text-bone" : "border-line-2 text-mute hover:text-bone"
                  }`}
                >
                  <PlatformGlyph platform={p} />
                  <span className="hidden sm:inline">{platformInfo[p].short}</span>
                </button>
              ))}
            </div>
            <label className="mt-4 block">
              <span className="label mb-1.5 block text-mute">{platformInfo[platform].short} handle</span>
              <input name="handle" required autoComplete="off" spellCheck={false} placeholder={connectInfo[platform].example} className="field" />
            </label>
            {platform === "INSTAGRAM_REELS" && (
              <p className="label mt-2 text-dim">Instagram accounts need to be Creator or Business accounts (free to switch in settings).</p>
            )}
            <div className="mt-4">
              <Submit pendingText="Getting your code">Get my code</Submit>
            </div>
            <Result state={state && !state.ok ? state : null} />
          </motion.form>
        ) : (
          <motion.div
            key={claim.accountId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <p className="label text-mute">Connecting @{claim.handle}</p>
            <h2 className="wide mt-1 text-lg font-semibold text-bone">Put this code in your bio</h2>
            <div className="mt-4">
              <CopyCode code={claim.code} />
            </div>
            <ol className="mt-5 space-y-2 text-[0.9375rem] text-mute">
              <li className="flex gap-3">
                <span className="tabular-nums text-signal">1</span> Open {connectInfo[platform].bioWhere}.
              </li>
              <li className="flex gap-3">
                <span className="tabular-nums text-signal">2</span> Paste the code anywhere in your bio and save.
              </li>
              <li className="flex gap-3">
                <span className="tabular-nums text-signal">3</span> Come back and check. The code works for 48 hours.
              </li>
            </ol>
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

function Details({ a }: { a: AccountView }) {
  const [state, action] = useActionState(accountDetailsAction, null);
  // Saves as soon as a menu changes; campaigns can limit niches and audiences.
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-2" onChange={(e) => e.currentTarget.requestSubmit()}>
      <input type="hidden" name="accountId" value={a.id} />
      <label>
        <span className="sr-only">Niche</span>
        <select name="niche" defaultValue={a.niche ?? ""} className="field !h-10 !text-[0.875rem]">
          <option value="">Niche: not set</option>
          {NICHES.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">Audience</span>
        <select name="audience" defaultValue={a.audience ?? ""} className="field !h-10 !text-[0.875rem]">
          <option value="">Audience: not set</option>
          {AUDIENCES.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <div className="sm:col-span-2">
        <Result state={state && !state.ok ? state : null} />
      </div>
    </form>
  );
}

function SmallAction({ action, accountId, children, confirm, danger }: { action: typeof refreshAccountAction; accountId: string; children: React.ReactNode; confirm?: string; danger?: boolean }) {
  const [state, run] = useActionState(action, null);
  return (
    <form action={run} onSubmit={(e) => confirm && !window.confirm(confirm) && e.preventDefault()}>
      <input type="hidden" name="accountId" value={accountId} />
      <button type="submit" className={`label inline-flex h-8 items-center gap-1.5 rounded-full px-3 transition-colors ${danger ? "text-mute hover:bg-blood/10 hover:text-[#ff8b70]" : "text-mute hover:bg-bone/5 hover:text-bone"}`}>
        {children}
      </button>
      {state && !state.ok && <p className="label mt-1 max-w-[16rem] text-[#ff9a80]">{state.error}</p>}
    </form>
  );
}

export function AccountCard({ a }: { a: AccountView }) {
  return (
    <li className="rounded-[18px] border border-line bg-panel p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-panel-3 text-bone">
          <PlatformGlyph platform={a.platform} className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex max-w-full items-center gap-1.5 text-bone">
            <span className="truncate font-medium">@{a.handle}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-dim group-hover:text-bone" aria-hidden />
          </a>
          <p className="label mt-0.5 truncate text-dim">
            {a.status === "VERIFIED" ? (a.followers != null ? `${compact(a.followers)} followers` : "Follower count hidden") : `Waiting for the code in your ${platformInfo[a.platform].short} bio`}
          </p>
        </div>
        <StatusPill status={a.status} />
      </div>

      {a.status === "PENDING" ? (
        <div className="mt-4 space-y-3">
          <CopyCode code={a.code} />
          <div className="flex flex-wrap items-start justify-between gap-2">
            <CheckBio accountId={a.id} />
            <SmallAction action={disconnectAccountAction} accountId={a.id} confirm={`Cancel connecting @${a.handle}?`} danger>
              Cancel
            </SmallAction>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <Details a={a} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SmallAction action={refreshAccountAction} accountId={a.id}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Refresh followers
            </SmallAction>
            <SmallAction action={disconnectAccountAction} accountId={a.id} confirm={`Disconnect @${a.handle}? It will leave any campaigns it's in.`} danger>
              Disconnect
            </SmallAction>
          </div>
        </div>
      )}
    </li>
  );
}
