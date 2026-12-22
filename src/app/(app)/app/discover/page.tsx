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
          live.length ? (
            <>
              {live.length} live {live.length === 1 ? "campaign" : "campaigns"}
              {open > 0 && (
                <>
                  , <span className="text-bone">{money(open)}</span> still to earn
                </>
              )}
              .
            </>
          ) : (
            "Live campaigns show up here."
          )
        }
      />
      <h2 className="sr-only">Live campaigns</h2>
      <Board campaigns={live} hrefBase="/app/campaigns" seenKey="discover" />
    </>
  );
}
