import { getBoard } from "@/lib/server/campaigns";
import { PageTitle } from "@/components/app/Shell";
import { Tabs } from "@/components/admin/Filters";
import { Board } from "@/components/earn/Board";
import { money } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Discover campaigns" };

const VIEWS = [
  ["ALL", "Live"],
  ["ended", "Ended"],
  ["everything", "All campaigns"],
] as const;

export default async function Discover({ searchParams }: PageProps<"/app/discover">) {
  const sp = (await searchParams) as { show?: string };
  const show = sp.show === "ended" || sp.show === "everything" ? sp.show : "ALL";
  const board = await getBoard();
  const open = board.live.filter((c) => c.status === "ACTIVE").reduce((n, c) => n + (c.stats.remaining ?? 0), 0);
  const list = show === "ended" ? board.ended : show === "everything" ? [...board.live, ...board.ended] : board.live;
  return (
    <>
      <PageTitle
        title="Discover"
        sub={
          board.live.length
            ? `${board.live.filter((c) => c.status === "ACTIVE").length} campaigns are live with ${money(open)} of budget still open. Open one to read the brief, the payout rules and join.`
            : "No campaigns are live right now. Ended campaigns are still here so you can see what they paid."
        }
      />
      <div className="mb-6">
        <Tabs base="/app/discover" param="show" value={show} options={VIEWS} query={sp} />
      </div>
      <Board campaigns={list} hrefBase="/app/campaigns" emptyText={show === "ended" ? "No campaigns have ended yet." : "No campaigns match this filter."} />
    </>
  );
}
