import { requireAdmin } from "@/lib/server/auth";
import { botPromos } from "@/lib/server/bot";
import { PageTitle, Empty } from "@/components/app/Shell";
import { Who } from "@/components/app/Rows";
import { ago } from "@/lib/format";

// Per-user page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata = { title: "Promo offers" };

export default async function Promos() {
  await requireAdmin();
  const promos = await botPromos();
  return (
    <>
      <PageTitle title="Promo offers" sub="Offers people posted to the bot: who sent them, what they sell and their prices." />
      {promos.length ? (
        <ul data-dm className="dm-list grid gap-x-14 lg:grid-cols-2">
          {promos.map((p) => (
            <li key={p.id} className="min-w-0 border-t border-line py-7">
              <Who href={`/admin/members/${p.submittedBy.id}`} src={p.submittedBy.avatarUrl} name={p.contactName || p.submittedBy.globalName || p.submittedBy.username} sub={ago(p.createdAt)} size={40} />
              {(p.services || p.pricing) && (
                <dl className="mt-5 space-y-3">
                  {p.services && (
                    <div>
                      <dt className="text-[0.9rem] text-dim">Services</dt>
                      <dd className="mt-0.5 text-bone">{p.services}</dd>
                    </div>
                  )}
                  {p.pricing && (
                    <div>
                      <dt className="text-[0.9rem] text-dim">Pricing</dt>
                      <dd className="mt-0.5 text-bone">{p.pricing}</dd>
                    </div>
                  )}
                </dl>
              )}
              <p className="mt-5 whitespace-pre-wrap break-words border-l-2 border-line-2 pl-4 text-[0.9375rem] leading-relaxed text-mute">{p.rawMessage}</p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No promo offers yet" />
      )}
    </>
  );
}
