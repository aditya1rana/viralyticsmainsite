import { getLiveCampaigns } from "@/lib/server/campaigns";
import { PageTitle } from "@/components/app/Shell";
import { Board } from "@/components/earn/Board";
import { money } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Discover campaigns" };

export default async function Discover() {
  const live = await getLiveCampaigns();
  const open = live.reduce((n, c) => n + (c.stats.remaining ?? 0), 0);
  return (
    <>
      <PageTitle
        title="Discover"
        sub={
          live.length
            ? `${live.length} live campaign${live.length === 1 ? "" : "s"} with ${money(open)} of budget open. Open one to read the brief and join.`
            : "No campaigns are live right now. New ones are announced in the Discord."
        }
      />
      <Board campaigns={live} hrefBase="/app/campaigns" emptyText="No live campaigns on this platform right now." />
    </>
  );
}
