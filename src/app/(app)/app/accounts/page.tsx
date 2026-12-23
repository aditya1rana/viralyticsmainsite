import { requireViewer } from "@/lib/server/auth";
import { myAccounts } from "@/lib/server/clipper";
import { MAX_ACCOUNTS_PER_USER } from "@/lib/server/accounts";
import { isConnectable } from "@/lib/platforms";
import { PageTitle, Panel } from "@/components/app/Shell";
import { AccountCard, ConnectFlow, type AccountView } from "@/components/app/Accounts";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Accounts" };

export default async function AccountsPage() {
  const viewer = await requireViewer("/app/accounts");
  const rows = await myAccounts(viewer.id);
  const accounts: AccountView[] = rows
    .filter((a) => isConnectable(a.platform))
    .map((a) => ({
      id: a.id,
      platform: a.platform as AccountView["platform"],
      handle: a.handle,
      displayName: a.displayName,
      profileUrl: a.profileUrl,
      status: a.status,
      code: a.verificationCode,
      verifiedAt: a.verifiedAt?.toISOString() ?? null,
      followers: a.followers,
      niche: a.niche,
      audience: a.audience,
    }));
  const pending = accounts.filter((a) => a.status === "PENDING");
  const verified = accounts.filter((a) => a.status === "VERIFIED");

  return (
    <>
      <PageTitle
        title="Accounts"
        sub={`Connect the pages you post from. A verified account proves your clips are yours. You can connect up to ${MAX_ACCOUNTS_PER_USER}.`}
      />
      <div className="grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ConnectFlow />
          <p className="mt-6 text-[0.9rem] text-dim">Accounts connected here also work with the Viralytics bot in Discord, and the other way round.</p>
        </div>
        <div className="space-y-14 xl:col-span-7">
          {pending.length > 0 && (
            <Panel title="Waiting for the bio code">
              <ul>
                {pending.map((a) => (
                  <AccountCard key={a.id} a={a} />
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Verified">
            {verified.length ? (
              <ul>
                {verified.map((a) => (
                  <AccountCard key={a.id} a={a} />
                ))}
              </ul>
            ) : (
              <p className="text-mute">No verified accounts yet. Connect one to join campaigns that need it.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
