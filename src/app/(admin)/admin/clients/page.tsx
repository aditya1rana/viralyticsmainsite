import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listClients } from "@/lib/server/clients";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { PageTitle, Panel } from "@/components/app/Shell";
import { NewClientForm } from "@/components/admin/ClientForms";
import { Pill } from "@/components/earn/bits";
import { ago, shortDate } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Clients" };

export default async function Clients() {
  await requireAdmin();
  const [clients, campaigns] = await Promise.all([
    listClients(),
    db.campaign.findMany({ where: { guildId: guildId() }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, status: true } }),
  ]);
  return (
    <>
      <PageTitle title="Clients" sub="Brand logins. A client signs in at /client and sees only the campaigns you give them: views, videos and a CSV export. These are the same logins as the bot's client portal." />
      <Panel title="New client" className="mb-6">
        <NewClientForm campaigns={campaigns} />
      </Panel>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>Client</th>
              <th>Username</th>
              <th>Campaigns</th>
              <th>Status</th>
              <th>Last sign-in</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/admin/clients/${c.id}`} className="text-bone hover:text-signal">
                    {c.displayName || c.username}
                  </Link>
                  {c.email && <span className="label block text-dim">{c.email}</span>}
                </td>
                <td className="font-mono text-[0.85rem] text-mute">{c.username}</td>
                <td className="max-w-[320px] text-mute">{c.campaignNames.length ? c.campaignNames.join(", ") : "None"}</td>
                <td>{c.isActive ? <Pill tone="live">On</Pill> : <Pill>Off</Pill>}</td>
                <td className="text-mute">{c.lastLoginAt ? ago(c.lastLoginAt) : "Never"}</td>
                <td className="text-mute">{shortDate(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!clients.length && <p className="px-5 py-10 text-center text-mute">No client logins yet.</p>}
      </div>
    </>
  );
}
