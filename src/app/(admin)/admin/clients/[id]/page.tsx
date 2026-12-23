import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getClient } from "@/lib/server/clients";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { deleteClientAction, updateClientAction } from "@/app/actions/bot";
import { PageTitle, Panel } from "@/components/app/Shell";
import { Field } from "@/components/admin/CampaignQuickEdit";
import { Switch } from "@/components/admin/Choice";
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
      <PageTitle
        title={c.displayName || c.username}
        back={{ href: "/admin/clients", label: "Clients" }}
        sub={`Username ${c.username}. Created ${shortDate(c.createdAt)}${c.createdBy ? ` by ${c.createdBy}` : ""}. ${c.lastLoginAt ? `Last signed in ${ago(c.lastLoginAt)}.` : "Hasn't signed in yet."}`}
      />
      <div className="grid grid-cols-1 gap-x-14 gap-y-14 xl:grid-cols-12">
        <Panel title="Details and access" className="xl:col-span-8">
          <ActionForm action={updateClientAction} hidden={{ id: c.id }}>
            <div className="fgrid gap-x-6 sm:grid-cols-2">
              <Field label="Client name">
                <input name="displayName" required maxLength={60} defaultValue={c.displayName ?? c.username} className="field" />
              </Field>
              <Field label="Email">
                <input name="email" type="email" maxLength={120} defaultValue={c.email ?? ""} className="field" />
              </Field>
              <Switch name="isActive" on={c.isActive} className="sm:col-span-2">
                Login switched on
              </Switch>
              <div className="sm:col-span-2">
                <span className="mb-3 block text-[0.9375rem] text-mute">Campaigns they can see</span>
                <CampaignPicker campaigns={campaigns} selected={c.campaigns.map((x) => x.campaignId)} />
              </div>
            </div>
          </ActionForm>
        </Panel>
        <div className="space-y-14 xl:col-span-4">
          <Panel title="Password" hint="Passwords are never shown after they're made. If the client lost theirs, make a new one.">
            <ResetPasswordForm id={c.id} />
          </Panel>
          <Panel title="Delete this login" hint="Deletes the login. Campaigns and clips aren't touched.">
            <ActionButton action={deleteClientAction} fields={{ id: c.id }} variant="danger" small={false} confirm={`Delete the login for ${c.displayName || c.username}? This can't be undone.`}>
              Delete client
            </ActionButton>
          </Panel>
        </div>
      </div>
    </>
  );
}
