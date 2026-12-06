import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/server/auth";
import { getClient } from "@/lib/server/clients";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { deleteClientAction, updateClientAction } from "@/app/actions/bot";
import { PageTitle, Panel } from "@/components/app/Shell";
import { ActionForm } from "@/components/admin/SettingsForms";
import { ActionButton } from "@/components/admin/ActionButton";
import { CampaignPicker, ResetPasswordForm } from "@/components/admin/ClientForms";
import { ago, shortDate } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Client" };

export default async function ClientPage({ params }: PageProps<"/admin/clients/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [c, campaigns] = await Promise.all([
    getClient(id),
    db.campaign.findMany({ where: { guildId: guildId() }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, status: true } }),
  ]);
  if (!c) notFound();
  return (
    <>
      <Link href="/admin/clients" className="mb-4 inline-flex items-center gap-2 text-[0.9375rem] text-mute hover:text-bone">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Clients
      </Link>
      <PageTitle
        title={c.displayName || c.username}
        sub={`Username ${c.username}. Created ${shortDate(c.createdAt)}${c.createdBy ? ` by ${c.createdBy}` : ""}. ${c.lastLoginAt ? `Last signed in ${ago(c.lastLoginAt)}.` : "Hasn't signed in yet."}`}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel title="Details and access" className="xl:col-span-8">
          <ActionForm action={updateClientAction} hidden={{ id: c.id }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label mb-1.5 block text-mute">Client name</span>
                <input name="displayName" required maxLength={60} defaultValue={c.displayName ?? c.username} className="field" />
              </label>
              <label className="block">
                <span className="label mb-1.5 block text-mute">Email</span>
                <input name="email" type="email" maxLength={120} defaultValue={c.email ?? ""} className="field" />
              </label>
              <label className="flex items-center gap-3 sm:col-span-2">
                <input type="checkbox" name="isActive" defaultChecked={c.isActive} className="h-4 w-4 accent-[var(--signal)]" />
                <span className="text-bone">Login switched on</span>
              </label>
              <div className="sm:col-span-2">
                <span className="label mb-1.5 block text-mute">Campaigns they can see</span>
                <CampaignPicker campaigns={campaigns} selected={c.campaigns.map((x) => x.campaignId)} />
              </div>
            </div>
          </ActionForm>
        </Panel>
        <div className="space-y-6 xl:col-span-4">
          <Panel title="Password">
            <p className="mb-4 text-[0.9rem] text-mute">Passwords are never shown after they&apos;re made. If the client lost theirs, make a new one.</p>
            <ResetPasswordForm id={c.id} />
          </Panel>
          <Panel title="Remove">
            <p className="mb-4 text-[0.9rem] text-mute">Deletes the login. Campaigns and clips aren&apos;t touched.</p>
            <ActionButton action={deleteClientAction} fields={{ id: c.id }} variant="danger" small={false} confirm={`Delete the login for ${c.displayName || c.username}? This can't be undone.`}>
              Delete client
            </ActionButton>
          </Panel>
        </div>
      </div>
    </>
  );
}
