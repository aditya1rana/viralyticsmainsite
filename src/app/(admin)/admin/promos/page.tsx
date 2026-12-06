import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { botPromos } from "@/lib/server/bot";
import { PageTitle, Empty } from "@/components/app/Shell";
import { Avatar } from "@/components/earn/bits";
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
        <ul className="grid gap-4 lg:grid-cols-2">
          {promos.map((p) => (
            <li key={p.id} className="rounded-[18px] bg-panel p-5 ring-1 ring-line">
              <div className="flex items-center gap-3">
                <Avatar src={p.submittedBy.avatarUrl} name={p.submittedBy.globalName || p.submittedBy.username} size={30} />
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/members/${p.submittedBy.id}`} className="block truncate text-bone hover:text-signal">
                    {p.contactName || p.submittedBy.globalName || p.submittedBy.username}
                  </Link>
                  <p className="text-[0.8rem] text-dim">{ago(p.createdAt)}</p>
                </div>
              </div>
              <dl className="mt-4 space-y-2 text-[0.9rem]">
                {p.services && (
                  <div>
                    <dt className="text-mute">Services</dt>
                    <dd className="text-bone">{p.services}</dd>
                  </div>
                )}
                {p.pricing && (
                  <div>
                    <dt className="text-mute">Pricing</dt>
                    <dd className="text-bone">{p.pricing}</dd>
                  </div>
                )}
              </dl>
              <p className="mt-4 whitespace-pre-wrap rounded-xl bg-panel-2 p-3 text-[0.875rem] leading-relaxed text-mute">{p.rawMessage}</p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No promo offers yet" />
      )}
    </>
  );
}
