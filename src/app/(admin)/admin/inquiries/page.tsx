import { requireAdmin } from "@/lib/server/auth";
import { INQUIRY_FILTERS, listInquiries } from "@/lib/server/inquiries";
import { inquiryHandledAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/ActionButton";
import { Empty, PageTitle, Pager, Panel } from "@/components/app/Shell";
import { Fact, Facts } from "@/components/app/Rows";
import { Tabs, qs } from "@/components/admin/Filters";
import { Pill } from "@/components/earn/bits";
import { ago, count, duration } from "@/lib/format";
import { countryName } from "@/lib/countries";
import type { Journey } from "@/lib/server/visits";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Inquiries" };

/** Field names the form sends, as people read them. */
const LABELS: Record<string, string> = {
  website_or_social: "Website or social",
  campaign_or_account: "Campaign or account",
  service: "Service",
  budget: "Budget",
  timeline: "Timeline",
};
const SHOWN_ELSEWHERE = new Set(["name", "email", "company", "message", "form_type"]);

export default async function Inquiries({ searchParams }: PageProps<"/admin/inquiries">) {
  await requireAdmin();
  const sp = (await searchParams) as { filter?: string; page?: string };
  const data = await listInquiries({ filter: sp.filter, page: Number(sp.page) || 1 });

  return (
    <>
      <PageTitle
        title="Inquiries"
        sub={data ? `${count(data.open, "message", "messages")} waiting. Everything sent through the contact and support forms, also emailed to the team.` : "Messages sent through the contact and support forms."}
      />
      {!data ? (
        <Panel title="Saved inquiries aren't switched on yet">
          <p className="max-w-[62ch] text-[0.9375rem] leading-relaxed text-mute">
            The database doesn&apos;t have the inquiries table yet. Messages are still emailed to the team in the meantime.
          </p>
        </Panel>
      ) : (
        <>
          <Tabs
            base="/admin/inquiries"
            param="filter"
            value={data.filter === "open" ? "ALL" : data.filter}
            options={Object.entries(INQUIRY_FILTERS).map(([k, v]) => [k === "open" ? "ALL" : k, v] as const)}
            query={{}}
            label="Filter messages"
          />
          {data.rows.length ? (
            <ul data-dm className="dm-list">
              {data.rows.map((i) => {
                const extra = Object.entries((i.fields ?? {}) as Record<string, string>).filter(([k, v]) => v && !SHOWN_ELSEWHERE.has(k));
                return (
                  <li key={i.id} className="grid gap-x-12 gap-y-5 border-b border-line py-9 last:border-b-0 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span className="wide text-[1.25rem] font-semibold leading-snug text-bone">{i.name}</span>
                        {i.company && <span className="text-mute">{i.company}</span>}
                        <Pill tone={i.kind === "support" ? "warn" : "live"}>{i.kind === "support" ? "Support" : "Inquiry"}</Pill>
                      </p>
                      <p className="mt-1 text-[0.9375rem] text-dim" title={i.createdAt.toISOString()}>
                        {ago(i.createdAt)} on {i.host}
                        {i.handledAt && `, handled ${ago(i.handledAt)}`}
                      </p>
                      <p className="mt-4 max-w-[68ch] whitespace-pre-wrap break-words leading-relaxed text-bone">{i.message}</p>
                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <a href={`mailto:${i.email}`} className="inline-flex h-11 max-w-full items-center rounded-full bg-bone px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-white">
                          <span className="truncate">Reply to {i.email}</span>
                        </a>
                        <ActionButton action={inquiryHandledAction} fields={{ id: i.id, handled: i.handledAt ? "0" : "1" }}>
                          {i.handledAt ? "Mark as waiting" : "Mark handled"}
                        </ActionButton>
                      </div>
                    </div>
                    <div className="min-w-0">
                      {extra.length > 0 && (
                        <Facts>
                          {extra.map(([k, v]) => (
                            <Fact key={k} k={LABELS[k] ?? k.replace(/_/g, " ")}>
                              {v}
                            </Fact>
                          ))}
                        </Facts>
                      )}
                      {data.journeys.get(i.id) && <HowTheyFoundUs j={data.journeys.get(i.id)!} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title={data.filter === "open" ? "Nothing waiting" : "No messages here"} />
          )}
          <Pager page={data.page} pages={data.pages} href={(p) => qs("/admin/inquiries", { filter: data.filter === "open" ? undefined : data.filter, page: p })} />
        </>
      )}
    </>
  );
}

/** The visit behind a message: where it started, the pages read, and from where. */
function HowTheyFoundUs({ j }: { j: Journey }) {
  const from = j.referrerUrl ?? j.referrer;
  const place = [j.city, j.region, j.country ? countryName(j.country) : null].filter(Boolean).join(", ");
  return (
    <div className="mt-4 text-[0.9375rem] leading-relaxed">
      <p className="flex flex-wrap items-center gap-2 text-mute">
        <span className="text-dim">Found the site through</span>
        <Pill tone={j.source === "Direct" || !j.source ? "quiet" : "live"}>{j.source ?? "Direct"}</Pill>
        {from && from.toLowerCase() !== j.source?.toLowerCase() && <span className="break-all">{from}</span>}
        {j.utmCampaign && <span>campaign {j.utmCampaign}</span>}
      </p>
      <p className="mt-2 text-mute">
        <span className="text-dim">
          Read {count(j.pages.length, "page", "pages")}
          {j.visits > 1 ? ` in ${count(j.visits, "visit", "visits")}` : ""}
          {j.seconds !== null ? `, ${duration(j.seconds)} in all` : ""}, starting {ago(j.startedAt)}:{" "}
        </span>
        <span className="break-words text-bone" title={j.pages.join("  →  ")}>
          {j.pages.slice(0, 12).join("  →  ")}
          {j.pages.length > 12 ? `  and ${j.pages.length - 12} more` : ""}
        </span>
      </p>
      {(place || j.network || j.device) && (
        <p className="mt-2 text-dim">{[place, j.network ? `on ${j.network}` : null, [j.device, j.browser].filter(Boolean).join(", "), j.language].filter(Boolean).join(". ")}</p>
      )}
    </div>
  );
}
