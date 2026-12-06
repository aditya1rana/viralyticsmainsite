import { requireAdmin } from "@/lib/server/auth";
import { botConfig, CONFIG_GROUPS } from "@/lib/server/bot";
import { saveBotConfigAction } from "@/app/actions/bot";
import { PageTitle } from "@/components/app/Shell";
import { ActionForm } from "@/components/admin/SettingsForms";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Bot settings" };

export default async function Settings() {
  await requireAdmin();
  const config = (await botConfig()) as Record<string, unknown> | null;
  const value = (k: string) => (config?.[k] == null ? "" : String(config[k]));
  return (
    <>
      <PageTitle
        title="Bot settings"
        sub="The same settings as the bot dashboard. The bot keeps its settings in memory for up to 10 minutes, so a change reaches it within that time. Empty id boxes mean not set."
      />
      <ActionForm action={saveBotConfigAction}>
        {CONFIG_GROUPS.map((g) => (
          <fieldset key={g.title} className="grid gap-x-8 gap-y-5 border-t border-line py-8 first:border-t-0 first:pt-0 lg:grid-cols-12">
            <legend className="sr-only">{g.title}</legend>
            <h2 className="font-medium text-bone lg:col-span-3">{g.title}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
              {g.fields.map(([key, label, kind]) =>
                kind === "bool" ? (
                  <label key={key} className="flex items-center gap-3 rounded-xl bg-panel px-4 py-3 ring-1 ring-line">
                    <input type="checkbox" name={key} defaultChecked={config ? Boolean(config[key]) : false} className="h-4 w-4 accent-[var(--signal)]" />
                    <span className="text-[0.9375rem] text-bone">{label}</span>
                  </label>
                ) : kind === "long" ? (
                  <label key={key} className="block sm:col-span-2 xl:col-span-3">
                    <span className="label mb-1.5 block text-mute">{label}</span>
                    <textarea name={key} rows={8} defaultValue={value(key)} className="field" />
                  </label>
                ) : (
                  <label key={key} className="block">
                    <span className="label mb-1.5 block text-mute">{label}</span>
                    <input
                      name={key}
                      defaultValue={value(key)}
                      inputMode={kind === "text" ? undefined : "numeric"}
                      placeholder={kind === "id" ? "Not set" : undefined}
                      className={`field ${kind === "id" ? "font-mono text-[0.875rem]" : ""}`}
                    />
                  </label>
                ),
              )}
            </div>
          </fieldset>
        ))}
      </ActionForm>
    </>
  );
}
