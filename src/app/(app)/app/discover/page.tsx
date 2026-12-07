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
            : "Live campaigns show up here, with their rate and budget left."
        }
      />
      <Board campaigns={live} hrefBase="/app/campaigns" seenKey="discover" />
    </>
  );
}
