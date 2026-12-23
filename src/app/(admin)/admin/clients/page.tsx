import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { listClients } from "@/lib/server/clients";
import { db } from "@/lib/server/db";
import { guildId } from "@/lib/server/env";
import { Empty, PageTitle, Panel, Table } from "@/components/app/Shell";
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
      {clients.length ? (
        <Table head={["Client", "Username", "Campaigns", "Status", "Last sign-in", "Created"]}>
          {clients.map((c) => (
            <tr key={c.id}>
              <td>
                <Link href={`/admin/clients/${c.id}`} className="hit text-[1.0625rem] text-bone transition-colors hover:text-signal">
                  {c.displayName || c.username}
                </Link>
                {c.email && <span className="block text-[0.875rem] text-dim">{c.email}</span>}
              </td>
              <td data-l="Username" className="text-mute">
                {c.username}
              </td>
              <td data-l="Campaigns" data-wide className="max-w-[320px] text-mute">
                {c.campaignNames.length ? c.campaignNames.join(", ") : "None"}
              </td>
              <td data-l="Status">{c.isActive ? <Pill tone="live">On</Pill> : <Pill>Off</Pill>}</td>
              <td data-l="Last sign-in" className="text-mute">
                {c.lastLoginAt ? ago(c.lastLoginAt) : "Never"}
              </td>
              <td data-l="Created" className="whitespace-nowrap text-mute">
                {shortDate(c.createdAt)}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No client logins yet">Make one below and send it to the brand.</Empty>
      )}
      <Panel title="New client" hint="You get a username and password to send them." className="mt-16">
        <NewClientForm campaigns={campaigns} />
      </Panel>
    </>
  );
}
