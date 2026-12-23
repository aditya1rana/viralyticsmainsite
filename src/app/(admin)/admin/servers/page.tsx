import { requireAdmin } from "@/lib/server/auth";
import { botServers } from "@/lib/server/bot";
import { Empty, PageTitle, Table } from "@/components/app/Shell";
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
      <PageTitle title="Servers" sub="Every Discord server the bot has joined and whether its subscription is on. Turn subscriptions on or off in the bot dashboard: switching one on also installs the bot's commands in that server, which only the bot can do." />
      {servers.length ? (
        <Table head={["Server", "Subscription", "Plan", "Expires", ">Members", "Bot joined"]}>
          {servers.map((g) => (
            <tr key={g.id}>
              <td>
                <span className="block text-bone">{g.name}</span>
                <span className="block font-mono text-[0.875rem] text-dim">{g.id}</span>
                {g.home && <span className="block text-[0.9rem] text-signal">This site&apos;s server</span>}
              </td>
              <td data-l="Subscription">
                {g.isSubscribed ? (
                  <Pill tone="live" dot>
                    On
                  </Pill>
                ) : (
                  <Pill>Off</Pill>
                )}
              </td>
              <td data-l="Plan" className="text-mute">
                {g.subscriptionTier.charAt(0) + g.subscriptionTier.slice(1).toLowerCase()}
              </td>
              <td data-l="Expires" className="whitespace-nowrap text-mute">
                {g.isSubscribed ? (g.subscriptionExpiresAt ? shortDate(g.subscriptionExpiresAt) : "Never") : <span className="text-dim">Not on</span>}
              </td>
              <td data-l="Members" className="text-right">
                {whole(g.members)}
              </td>
              <td data-l="Bot joined" className="whitespace-nowrap text-mute">
                {shortDate(g.joinedAt)}
                {g.leftAt ? `, left ${shortDate(g.leftAt)}` : ""}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="The bot isn't in any server yet" />
      )}
    </>
  );
}
