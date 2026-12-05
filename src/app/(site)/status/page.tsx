import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Section";
import { getStatusReport, type ServiceCheck } from "@/lib/status";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "System status",
  description: "Live status checks for the Viralytics website, booking, Discord community and inquiry forms.",
  alternates: { canonical: "/status" },
};

const stateUi: Record<ServiceCheck["state"], { label: string; dot: string; text: string }> = {
  operational: { label: "Operational", dot: "bg-[#3ddc84]", text: "text-[#3ddc84]" },
  degraded: { label: "Slow", dot: "bg-flare", text: "text-flare" },
  down: { label: "Unreachable", dot: "bg-signal", text: "text-signal" },
};

async function StatusBoard() {
  const report = await getStatusReport();
  const worst = report.services.some((s) => s.state === "down")
    ? "down"
    : report.services.some((s) => s.state === "degraded")
      ? "degraded"
      : "operational";
  const headline =
    worst === "operational" ? "All systems operational" : worst === "degraded" ? "Some services are slow" : "Some services are unreachable";
  const time = new Date(report.checkedAt);

  return (
    <>
      <div
        className={`flex flex-col gap-4 rounded-3xl border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 ${
          worst === "operational" ? "border-[#3ddc84]/30 bg-[#3ddc84]/[0.06]" : "border-signal/40 bg-signal/[0.08]"
        }`}
      >
        <div className="flex items-center gap-4">
          <span className={`rec-dot ${worst === "operational" ? "green" : ""} !h-3 !w-3`} aria-hidden />
          <p className="display text-2xl sm:text-3xl">{headline}</p>
        </div>
        <p className="label text-mute">
          Checked{" "}
          <time dateTime={report.checkedAt} className="text-bone">
            {time.toUTCString().replace("GMT", "UTC")}
          </time>
        </p>
      </div>

      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-panel">
        {report.services.map((s) => {
          const ui = stateUi[s.state];
          return (
            <li key={s.id} className="grid gap-4 px-6 py-6 sm:grid-cols-[1fr_auto] sm:items-center sm:px-8">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="wide text-lg font-semibold">{s.name}</p>
                  <span className="label rounded-full border border-line-2 px-2 py-0.5 text-dim">{s.provider}</span>
                </div>
                <p className="mt-1 text-mute">{s.description}</p>
                <p className="mono mt-2 text-xs text-dim">
                  {s.detail}
                  {s.latencyMs !== null && ` · ${s.latencyMs} ms`}
                </p>
              </div>
              <div className="flex items-center gap-5 sm:justify-end">
                {s.providerStatusUrl && (
                  <a
                    href={s.providerStatusUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="label inline-flex items-center gap-1 text-dim hover:text-bone"
                  >
                    Provider status <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
                <span className={`label inline-flex items-center gap-2 ${ui.text}`}>
                  <span className={`h-2 w-2 rounded-full ${ui.dot}`} aria-hidden />
                  {ui.label}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function BoardSkeleton() {
  return (
    <div aria-busy className="space-y-6">
      <div className="h-24 animate-pulse rounded-3xl border border-line bg-panel" />
      <div className="h-[420px] animate-pulse rounded-3xl border border-line bg-panel" />
    </div>
  );
}

export default function StatusPage() {
  return (
    <>
      <PageHero
        eyebrow="System status"
        tc="SYS"
        title="Live service status."
        intro="Automated server-side checks of the services you rely on when working with us. Results refresh every few minutes."
        crumbs={[{ label: "Status", href: "/status" }]}
      />
      <section className="py-16 sm:py-20">
        <Container className="max-w-4xl">
          <Suspense fallback={<BoardSkeleton />}>
            <StatusBoard />
          </Suspense>
          <div className="mt-10 grid gap-4 text-sm text-mute sm:grid-cols-2">
            <p className="rounded-2xl border border-line p-5">
              Third-party services (Cal.com, Discord, FormSubmit) run on their own infrastructure. If one is
              unreachable, email us at{" "}
              <a href={`mailto:${site.email}`} className="text-bone underline decoration-signal underline-offset-4">
                {site.email}
              </a>
              .
            </p>
            <p className="rounded-2xl border border-line p-5">
              Monitoring tools can poll{" "}
              <a href="/api/health" className="mono text-bone underline decoration-signal underline-offset-4">
                /api/health
              </a>{" "}
              for a machine-readable health response.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
