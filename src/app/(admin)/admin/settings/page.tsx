import { requireAdmin } from "@/lib/server/auth";
import { botConfig, CONFIG_GROUPS } from "@/lib/server/bot";
import { saveBotConfigAction } from "@/app/actions/bot";
import { PageTitle } from "@/components/app/Shell";
import { Field } from "@/components/admin/CampaignQuickEdit";
import { Switch } from "@/components/admin/Choice";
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
      <PageTitle title="Bot settings" sub="The same settings as the bot dashboard. The bot keeps its settings in memory for up to 10 minutes, so a change reaches it within that time. Empty id boxes mean not set." />
      <ActionForm action={saveBotConfigAction}>
        {CONFIG_GROUPS.map((g) => (
          <fieldset key={g.title} data-dm className="drule grid gap-x-14 gap-y-6 pb-12 pt-6 lg:grid-cols-12">
            <legend className="sr-only">{g.title}</legend>
            <h2 className="wide text-[1.25rem] font-semibold leading-snug text-bone lg:col-span-4 xl:col-span-3">{g.title}</h2>
            <div className="fgrid grid-cols-2 gap-x-4 sm:gap-x-6 lg:col-span-8 xl:col-span-9 xl:grid-cols-3">
              {g.fields.some(([, , kind]) => kind === "bool") && (
                <div className="col-span-full flex flex-wrap gap-x-9 gap-y-1">
                  {g.fields
                    .filter(([, , kind]) => kind === "bool")
                    .map(([key, label]) => (
                      <Switch key={key} name={key} on={config ? Boolean(config[key]) : false}>
                        {label}
                      </Switch>
                    ))}
                </div>
              )}
              {g.fields
                .filter(([, , kind]) => kind !== "bool")
                .map(([key, label, kind]) =>
                  kind === "long" ? (
                    <Field key={key} label={label} className="col-span-full">
                      <textarea name={key} rows={8} defaultValue={value(key)} className="field" />
                    </Field>
                  ) : (
                    <Field key={key} label={label} className={kind === "id" ? "col-span-2 sm:col-span-1" : ""}>
                      <input
                        name={key}
                        defaultValue={value(key)}
                        inputMode={kind === "text" ? undefined : "numeric"}
                        placeholder="Not set"
                        className={`field ${kind === "id" ? "font-mono" : ""}`}
                      />
                    </Field>
                  ),
                )}
            </div>
          </fieldset>
        ))}
      </ActionForm>
    </>
  );
}
