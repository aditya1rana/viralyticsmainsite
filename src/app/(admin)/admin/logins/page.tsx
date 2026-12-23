import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { COOKIE_FILTERS, cookieState, loginLog, loginOverview, loginPeople, missingTable, type CookieState } from "@/lib/server/logins";
import { loginsPerDay } from "@/lib/server/analytics";
import { lastActive } from "@/lib/server/visits";
import { revokeLoginAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/ActionButton";
import { SESSION_MAX_AGE } from "@/lib/server/session";
import { Empty, Note, PageTitle, Pager, Panel, Stat, Stats, Table } from "@/components/app/Shell";
import { Who } from "@/components/app/Rows";
import { Bars, DailyColumns } from "@/components/charts/Charts";
import { FilterRow, Tabs, qs, searchButton, searchForm } from "@/components/admin/Filters";
import { Pill } from "@/components/earn/bits";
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
          <Stats className="grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
            <Stat label="Signed in, 24 hours" value={whole(o.day)} hint={plural(o.day, "person", "people")} />
            <Stat label="Signed in, 7 days" value={whole(o.week)} hint={plural(o.week, "person", "people")} />
            <Stat label="Signed in, 30 days" value={whole(o.month)} hint={count(o.signIns, "sign-in", "sign-ins")} />
            <Stat label="Active cookies" value={whole(o.active)} hint={`${count(o.activePeople, "person", "people")} signed in now`} />
            <Stat label="Signed out, 30 days" value={whole(o.signOuts)} hint="used Sign out" />
            <Stat label="Ever signed in" value={whole(o.ever)} hint={plural(o.ever, "person", "people")} />
          </Stats>

          <Panel title="Sign-ins per day" className="mt-14">
            <DailyColumns data={perDay} unit={["sign-in", "sign-ins"]} />
          </Panel>

          <div className="mt-14 grid grid-cols-1 gap-x-14 gap-y-14 lg:grid-cols-3">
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

          <div className="mt-16">
            <FilterRow>
              <Tabs base="/admin/logins" param="view" value={view === "people" ? "ALL" : view} options={VIEWS} query={{ q: sp.q }} label="What to show" />
              <form className={searchForm} action="/admin/logins">
                {view === "log" && <input type="hidden" name="view" value="log" />}
                {view === "log" && sp.user && <input type="hidden" name="user" value={sp.user} />}
                {view === "log" && sp.state && <input type="hidden" name="state" value={sp.state} />}
                <input name="q" defaultValue={sp.q} placeholder="Name or Discord id" aria-label="Name or Discord id" className="field" />
                <button className={searchButton}>Search</button>
              </form>
            </FilterRow>
          </div>

          {view === "people" ? (
            <People q={sp.q} page={page} me={admin.id} />
          ) : (
            <Log q={sp.q} page={page} state={sp.state} user={sp.user} me={admin.id} />
          )}
        </>
      )}

      <Panel title="Cookies the site sets" className="mt-20">
        <Table head={["Cookie", "What it does", "Lasts", "Sent to"]}>
          {COOKIES.map((c) => (
            <tr key={c.name}>
              <td className="whitespace-nowrap text-bone">{c.name}</td>
              <td data-l="What it does" className="text-mute">
                {c.job}
              </td>
              <td data-l="Lasts">{c.lasts}</td>
              <td data-l="Sent to" className="text-mute">
                {c.where}
              </td>
            </tr>
          ))}
        </Table>
        <p className="mt-5 max-w-[75ch] text-[0.9375rem] leading-relaxed text-mute">
          Page scripts can&apos;t read either cookie, and the site sets no analytics or advertising cookies. An active cookie means it hasn&apos;t expired, been signed out or been replaced by a new sign-in in
          that browser. Signing a device out here stops its cookie working at
          once. The site can&apos;t see someone clearing cookies in their own browser.
        </p>
      </Panel>
    </>
  );
}

// `me` is the admin looking: their own sign-ins aren't marked new, the same as in the menu count.
async function People({ q, page, me }: { q?: string; page: number; me: string }) {
  const data = await loginPeople({ q, page });
  const active = await lastActive(data.rows.map((r) => r.id));
  if (!data.rows.length) return <Empty title={q ? "No one who has signed in matches" : "No one has signed in since login history started"} />;
  return (
    <>
      <Table head={["Person", "Last sign-in", "Last active", "Latest browser", ">Sign-ins", "Cookies", "First sign-in"]} wide>
        {data.rows.map((r) => (
          <tr key={r.id}>
            <td>
              <span className="flex min-w-0 items-center gap-3">
                <Who href={`/admin/users/${r.id}`} src={r.avatarUrl} name={r.globalName || r.username} sub={`@${r.username}`} />
                {r.id !== me && <NewMark seenKey="admin-logins" at={r.last} label="Signed in" firstAt={r.first} firstLabel="First time" />}
              </span>
            </td>
            <td data-l="Last sign-in" className="whitespace-nowrap text-mute" title={new Date(r.last).toISOString()}>
              {ago(r.last)}
            </td>
            <td data-l="Last active" className="whitespace-nowrap text-mute">
              {active.get(r.id) ? ago(active.get(r.id)!) : "Not seen yet"}
            </td>
            <td data-l="Latest browser">
              {device(r)}
              <span className="block text-[0.875rem] text-dim">{[r.device, r.country && countryName(r.country)].filter(Boolean).join(", ") || "Location unknown"}</span>
            </td>
            <td data-l="Sign-ins" className="text-right">
              <Link href={qs("/admin/logins", { view: "log", user: r.id })} className="hit text-bone underline decoration-line-2 underline-offset-4 transition-colors hover:text-signal">
                {whole(r.logins)}
              </Link>
            </td>
            <td data-l="Cookies" className="whitespace-nowrap">
              {r.active ? (
                <Pill tone="live" dot>
                  {whole(r.active)} active
                </Pill>
              ) : (
                <Pill>None active</Pill>
              )}
            </td>
            <td data-l="First sign-in" className="whitespace-nowrap text-mute">
              {shortDate(r.first)}
            </td>
          </tr>
        ))}
      </Table>
      <Note>{count(data.total, "person", "people")}. Several active cookies means they&apos;re signed in on more than one browser or device.</Note>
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
      <div className="mt-5">
        <Tabs
          base="/admin/logins"
          param="state"
          value={data.state === "all" ? "ALL" : data.state}
          options={Object.entries(COOKIE_FILTERS).map(([k, v]) => [k === "all" ? "ALL" : k, v] as const)}
          query={query}
          label="Which cookies"
        />
      </div>
      <p className="mt-4 text-[0.9375rem] text-mute">
        {count(data.total, "sign-in", "sign-ins")}
        {user && (
          <>
            {" "}
            by one person.{" "}
            <Link href={qs("/admin/logins", { ...query, user: undefined })} className="hit text-bone underline decoration-line-2 underline-offset-4 hover:text-signal">
              Show everyone
            </Link>
          </>
        )}
      </p>
      {data.rows.length ? (
        <Table head={["Person", "Signed in", "Browser", "Address", "Cookie", ">Change"]}>
          {data.rows.map((r) => {
            const s = cookieState(r, now);
            return (
              <tr key={r.id}>
                <td>
                  <span className="flex min-w-0 items-center gap-3">
                    <Who href={`/admin/users/${r.user.id}`} src={r.user.avatarUrl} name={r.user.globalName || r.user.username} sub={`@${r.user.username}`} />
                    {r.user.id !== me && <NewMark seenKey="admin-logins" at={r.createdAt} />}
                  </span>
                </td>
                <td data-l="Signed in" title={r.createdAt.toISOString()}>
                  {ago(r.createdAt)}
                  <span className="block text-[0.875rem] text-dim">{r.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</span>
                </td>
                <td data-l="Browser">
                  {device(r)}
                  <span className="block text-[0.875rem] text-dim">{[r.device, r.country && countryName(r.country)].filter(Boolean).join(", ") || "Location unknown"}</span>
                </td>
                <td data-l="Address" className="text-mute">
                  {r.host}
                </td>
                <td data-l="Cookie">
                  <Pill tone={STATE[s].tone} dot={s === "active"}>
                    {STATE[s].label}
                  </Pill>
                  <span className="mt-1 block text-[0.875rem] text-dim">
                    {s === "active" ? `until ${shortDate(r.expiresAt)}` : s === "expired" ? `on ${shortDate(r.expiresAt)}` : r.endedAt ? ago(r.endedAt) : ""}
                  </span>
                </td>
                <td className="text-right">
                  {s === "active" && (
                    <ActionButton action={revokeLoginAction} fields={{ id: r.id }} confirm="Sign this browser out? They'll need to sign in again there.">
                      Sign out this device
                    </ActionButton>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      ) : (
        <Empty title="No sign-ins match" />
      )}
      <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/logins", { ...query, page: p })} />
    </>
  );
}
