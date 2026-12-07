import { requireAdmin } from "@/lib/server/auth";
import { INQUIRY_FILTERS, listInquiries } from "@/lib/server/inquiries";
import { inquiryHandledAction } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/ActionButton";
import { PageTitle, Pager, Panel } from "@/components/app/Shell";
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
          <div className="mb-4">
            <Tabs
              base="/admin/inquiries"
              param="filter"
              value={data.filter === "open" ? "ALL" : data.filter}
              options={Object.entries(INQUIRY_FILTERS).map(([k, v]) => [k === "open" ? "ALL" : k, v] as const)}
              query={{}}
            />
          </div>
          {data.rows.length ? (
            <ul className="space-y-3">
              {data.rows.map((i) => {
                const extra = Object.entries((i.fields ?? {}) as Record<string, string>).filter(([k, v]) => v && !SHOWN_ELSEWHERE.has(k));
                return (
                  <li key={i.id} className="rounded-[18px] border border-line bg-panel p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-bone">{i.name}</span>
                          {i.company && <span className="text-mute">{i.company}</span>}
                          <Pill tone={i.kind === "support" ? "warn" : "live"}>{i.kind === "support" ? "Support" : "Inquiry"}</Pill>
                          {i.handledAt && <Pill>Handled {ago(i.handledAt)}</Pill>}
                        </p>
                        <a href={`mailto:${i.email}`} className="mt-1 block text-[0.9rem] text-mute underline decoration-line-2 underline-offset-4 hover:text-bone">
                          {i.email}
                        </a>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[0.85rem] text-dim" title={i.createdAt.toISOString()}>
                          {ago(i.createdAt)} on {i.host}
                        </span>
                        <ActionButton action={inquiryHandledAction} fields={{ id: i.id, handled: i.handledAt ? "0" : "1" }}>
                          {i.handledAt ? "Mark as waiting" : "Mark handled"}
                        </ActionButton>
                      </div>
                    </div>
                    <p className="mt-4 max-w-[75ch] whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-bone">{i.message}</p>
                    {data.journeys.get(i.id) && <HowTheyFoundUs j={data.journeys.get(i.id)!} />}
                    {extra.length > 0 && (
                      <dl className="mt-4 grid gap-x-6 gap-y-1 text-[0.85rem] sm:grid-cols-2">
                        {extra.map(([k, v]) => (
                          <div key={k} className="flex gap-2">
                            <dt className="text-dim">{LABELS[k] ?? k.replace(/_/g, " ")}</dt>
                            <dd className="min-w-0 break-words text-mute">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-[18px] border border-dashed border-line-2 px-6 py-12 text-center text-mute">{data.filter === "open" ? "Nothing waiting." : "No messages here."}</p>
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
    <div className="mt-4 rounded-[12px] border border-line bg-ink/40 px-4 py-3 text-[0.85rem] leading-relaxed">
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
