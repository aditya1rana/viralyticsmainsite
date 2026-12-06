import { requireAdmin } from "@/lib/server/auth";
import { botServers } from "@/lib/server/bot";
import { PageTitle } from "@/components/app/Shell";
import { Pill } from "@/components/earn/bits";
import { shortDate, whole } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Servers" };

export default async function Servers() {
  await requireAdmin();
  const servers = await botServers();
  return (
    <>
      <PageTitle
        title="Servers"
        sub="Every Discord server the bot has joined and whether its subscription is on. Turn subscriptions on or off in the bot dashboard: switching one on also installs the bot's commands in that server, which only the bot can do."
      />
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>Server</th>
              <th>Subscription</th>
              <th>Plan</th>
              <th>Expires</th>
              <th className="text-right">Members</th>
              <th>Bot joined</th>
            </tr>
          </thead>
          <tbody>
            {servers.map((g) => (
              <tr key={g.id}>
                <td>
                  <span className="block text-bone">
                    {g.name} {g.home && <span className="label ml-1 text-signal">this site&apos;s server</span>}
                  </span>
                  <span className="label font-mono text-dim">{g.id}</span>
                </td>
                <td>{g.isSubscribed ? <Pill tone="live" dot>On</Pill> : <Pill>Off</Pill>}</td>
                <td className="text-mute">{g.subscriptionTier.charAt(0) + g.subscriptionTier.slice(1).toLowerCase()}</td>
                <td className="text-mute">{g.isSubscribed ? (g.subscriptionExpiresAt ? shortDate(g.subscriptionExpiresAt) : "Never") : ""}</td>
                <td className="text-right tabular-nums">{whole(g.members)}</td>
                <td className="whitespace-nowrap text-mute">
                  {shortDate(g.joinedAt)}
                  {g.leftAt ? `, left ${shortDate(g.leftAt)}` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
