import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { COOKIE_FILTERS, cookieState, loginLog, loginOverview, loginPeople, missingTable, type CookieState } from "@/lib/server/logins";
import { loginsPerDay } from "@/lib/server/analytics";
import { lastActive } from "@/lib/server/visits";
import { revokeLoginAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/ActionButton";
import { SESSION_MAX_AGE } from "@/lib/server/session";
import { PageTitle, Pager, Panel, Stat } from "@/components/app/Shell";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { Tabs, qs } from "@/components/admin/Filters";
import { Avatar, Pill } from "@/components/earn/bits";
import { NewMark, SeenNow } from "@/components/app/NewSince";
import { ago, count, plural, shortDate, whole } from "@/lib/format";
import { countryName } from "@/lib/countries";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Website logins" };

const VIEWS = [
  ["ALL", "People"],
  ["log", "Every sign-in"],
] as const;


const device = (r: { browser: string | null; os: string | null; device: string | null }) =>
  [r.browser, r.os && `on ${r.os}`].filter(Boolean).join(" ") || r.device || "Unknown browser";

const STATE: Record<CookieState, { tone: "live" | "quiet" | "bad"; label: string }> = {
  active: { tone: "live", label: "Active" },
  signedout: { tone: "quiet", label: "Signed out" },
  replaced: { tone: "quiet", label: "Signed in again" },
  revoked: { tone: "bad", label: "Signed out by admin" },
  expired: { tone: "bad", label: "Expired" },
};

const COOKIES = [
  { name: "vx_session", job: "Keeps someone signed in. Holds their account id (their Discord id, or their Google account) and this sign-in's id, signed so it can't be edited.", lasts: `${SESSION_MAX_AGE / 86_400} days after their last visit`, where: "The whole site" },
  { name: "vx_oauth", job: "Checks that the Discord sign-in finishing is the one this browser started.", lasts: "10 minutes", where: "Sign-in only" },
];

export default async function Logins({ searchParams }: PageProps<"/admin/logins">) {
  const admin = await requireAdmin();
  const sp = (await searchParams) as { view?: string; q?: string; page?: string; state?: string; user?: string };
  const view = sp.view === "log" ? "log" : "people";
  const page = Number(sp.page) || 1;
  const [o, perDay] = await Promise.all([
    loginOverview(),
    loginsPerDay(30).catch((e) => {
      if (missingTable(e)) return null;
      throw e;
    }),
  ]);

  return (
    <>
      <SeenNow seenKey="admin-logins" />
      <PageTitle title="Website logins" sub="Everyone who has signed in to the site with Discord or Google, when and from what, and whether their sign-in cookie still works." />

      {!o || !perDay ? (
        <Panel title="Login history isn't switched on yet">
          <p className="max-w-[62ch] text-[0.9375rem] leading-relaxed text-mute">
            The database doesn&apos;t have the sign-in table yet. Once the bot&apos;s schema is pushed to the database, every sign-in from then on shows up
            here. Signing in keeps working in the meantime.
          </p>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            <Stat label="Signed in, 24 hours" value={whole(o.day)} hint={plural(o.day, "person", "people")} />
            <Stat label="Signed in, 7 days" value={whole(o.week)} hint={plural(o.week, "person", "people")} />
            <Stat label="Signed in, 30 days" value={whole(o.month)} hint={count(o.signIns, "sign-in", "sign-ins")} />
            <Stat label="Active cookies" value={whole(o.active)} hint={`${count(o.activePeople, "person", "people")} signed in now`} />
            <Stat label="Signed out, 30 days" value={whole(o.signOuts)} hint="used Sign out" />
            <Stat label="Ever signed in" value={whole(o.ever)} hint={plural(o.ever, "person", "people")} />
          </div>

          <Panel title="Sign-ins per day" className="mt-4">
            <DailyColumns data={perDay} unit={["sign-in", "sign-ins"]} />
          </Panel>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Devices, 30 days">
              <Bars rows={o.devices.map((r) => ({ key: r.label, label: r.label, value: r.n }))} format={whole} empty="No sign-ins yet." />
            </Panel>
            <Panel title="Browsers, 30 days">
              <Bars rows={o.browsers.slice(0, 6).map((r) => ({ key: r.label, label: r.label, value: r.n }))} format={whole} empty="No sign-ins yet." />
            </Panel>
            <Panel title="Countries, 30 days">
              <Bars rows={o.countries.slice(0, 6).map((r) => ({ key: r.label, label: countryName(r.label), value: r.n }))} format={whole} empty="No sign-ins yet." />
            </Panel>
          </div>

          <div className="mb-4 mt-10 flex flex-wrap items-center justify-between gap-3">
            <Tabs base="/admin/logins" param="view" value={view === "log" ? "log" : "ALL"} options={VIEWS} query={{ q: sp.q }} />
            <form className="flex flex-wrap gap-2" action="/admin/logins">
              {view === "log" && <input type="hidden" name="view" value="log" />}
              {view === "log" && sp.state && <input type="hidden" name="state" value={sp.state} />}
              <input name="q" defaultValue={sp.q} placeholder="Name or Discord id" className="field !h-10 !w-56" aria-label="Search people" />
              <button className="h-10 rounded-full border border-line-2 px-4 text-[0.9375rem] text-bone hover:border-bone/40">Search</button>
            </form>
          </div>

          {view === "people" ? <People q={sp.q} page={page} me={admin.id} /> : <Log q={sp.q} page={page} state={sp.state} user={sp.user} me={admin.id} />}
        </>
      )}

      <Panel title="Cookies the site sets" className="mt-10" pad={false}>
        <div className="overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Cookie</th>
                <th>What it does</th>
                <th>Lasts</th>
                <th>Sent to</th>
              </tr>
            </thead>
            <tbody>
              {COOKIES.map((c) => (
                <tr key={c.name}>
                  <td className="whitespace-nowrap text-bone">{c.name}</td>
                  <td className="min-w-[18rem] text-mute">{c.job}</td>
                  <td className="whitespace-nowrap">{c.lasts}</td>
                  <td className="whitespace-nowrap text-mute">{c.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-5 py-4 text-[0.85rem] leading-relaxed text-dim">
          Page scripts can&apos;t read either cookie, and the site sets no analytics or advertising cookies. An active cookie means it hasn&apos;t expired,
          been signed out or been replaced by a new sign-in in that browser. Signing a device out here stops its cookie working at once. The site can&apos;t see someone clearing cookies in their own browser.
        </p>
      </Panel>
    </>
  );
}

// `me` is the admin looking: their own sign-ins aren't marked new, the same as in the menu count.
async function People({ q, page, me }: { q?: string; page: number; me: string }) {
  const data = await loginPeople({ q, page });
  const active = await lastActive(data.rows.map((r) => r.id));
  return (
    <>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>Person</th>
              <th>Last sign-in</th>
              <th>Last active</th>
              <th>Latest browser</th>
              <th className="text-right">Sign-ins</th>
              <th>Cookies</th>
              <th>First sign-in</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/admin/users/${r.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                    <Avatar src={r.avatarUrl} name={r.globalName || r.username} size={30} />
                    <span className="min-w-0">
                      <span className="block truncate">{r.globalName || r.username}</span>
                      <span className="block text-[0.8rem] text-dim">@{r.username}</span>
                    </span>
                    {r.id !== me && <NewMark seenKey="admin-logins" at={r.last} label="Signed in" firstAt={r.first} firstLabel="First time" />}
                  </Link>
                </td>
                <td className="whitespace-nowrap text-mute" title={new Date(r.last).toISOString()}>
                  {ago(r.last)}
                </td>
                <td className="whitespace-nowrap text-mute">{active.get(r.id) ? ago(active.get(r.id)!) : "Not seen yet"}</td>
                <td className="whitespace-nowrap">
                  {device(r)}
                  <span className="block text-[0.8rem] text-dim">
                    {[r.device, r.country && countryName(r.country)].filter(Boolean).join(", ") || "Location unknown"}
                  </span>
                </td>
                <td className="text-right tabular-nums">
                  <Link href={qs("/admin/logins", { view: "log", user: r.id })} className="text-bone underline decoration-line-2 underline-offset-4 hover:text-signal">
                    {whole(r.logins)}
                  </Link>
                </td>
                <td>{r.active ? <Pill tone="live" dot>{whole(r.active)} active</Pill> : <Pill>None active</Pill>}</td>
                <td className="whitespace-nowrap text-mute">{shortDate(r.first)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.rows.length && <p className="px-5 py-12 text-center text-mute">{q ? "No one who has signed in matches." : "No one has signed in since login history started."}</p>}
      </div>
      <p className="mt-3 text-[0.8rem] text-dim">{count(data.total, "person", "people")}. Several active cookies means they&apos;re signed in on more than one browser or device.</p>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/logins", { q, page: p })} />
    </>
  );
}

async function Log({ q, page, state, user, me }: { q?: string; page: number; state?: string; user?: string; me: string }) {
  const data = await loginLog({ q, page, state, user });
  const now = new Date();
  const query = { view: "log", q, user, state: data.state === "all" ? undefined : data.state };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs
          base="/admin/logins"
          param="state"
          value={data.state === "all" ? "ALL" : data.state}
          options={Object.entries(COOKIE_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)}
          query={query}
        />
        {user && (
          <Link href={qs("/admin/logins", { ...query, user: undefined })} className="text-[0.9rem] text-mute underline decoration-line-2 underline-offset-4 hover:text-bone">
            Showing one person. Show everyone
          </Link>
        )}
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-line bg-panel">
        <table className="dtable">
          <thead>
            <tr>
              <th>Person</th>
              <th>Signed in</th>
              <th>Browser</th>
              <th>Address</th>
              <th>Cookie</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => {
              const s = cookieState(r, now);
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/admin/users/${r.user.id}`} className="flex items-center gap-2.5 text-bone hover:text-signal">
                      <Avatar src={r.user.avatarUrl} name={r.user.globalName || r.user.username} size={30} />
                      <span className="min-w-0">
                        <span className="block truncate">{r.user.globalName || r.user.username}</span>
                        <span className="block text-[0.8rem] text-dim">@{r.user.username}</span>
                      </span>
                      {r.user.id !== me && <NewMark seenKey="admin-logins" at={r.createdAt} />}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap" title={r.createdAt.toISOString()}>
                    {ago(r.createdAt)}
                    <span className="block text-[0.8rem] text-dim">{r.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</span>
                  </td>
                  <td className="whitespace-nowrap">
                    {device(r)}
                    <span className="block text-[0.8rem] text-dim">{[r.device, r.country && countryName(r.country)].filter(Boolean).join(", ") || "Location unknown"}</span>
                  </td>
                  <td className="whitespace-nowrap text-mute">{r.host}</td>
                  <td className="whitespace-nowrap">
                    <Pill tone={STATE[s].tone} dot={s === "active"}>
                      {STATE[s].label}
                    </Pill>
                    <span className="mt-1 block text-[0.8rem] text-dim">
                      {s === "active" ? `until ${shortDate(r.expiresAt)}` : s === "expired" ? `on ${shortDate(r.expiresAt)}` : r.endedAt ? ago(r.endedAt) : ""}
                    </span>
                    {s === "active" && (
                      <div className="mt-2">
                        <ActionButton action={revokeLoginAction} fields={{ id: r.id }} confirm="Sign this browser out? They'll need to sign in again there.">
                          Sign out this device
                        </ActionButton>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!data.rows.length && <p className="px-5 py-12 text-center text-mute">No sign-ins match.</p>}
      </div>
      <p className="mt-3 text-[0.8rem] text-dim">{count(data.total, "sign-in", "sign-ins")}.</p>
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/logins", { ...query, page: p })} />
    </>
  );
}
