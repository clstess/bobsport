import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logout } from "@/app/actions/auth";
import { initials, namesOf } from "@/lib/names";
import { Breadcrumb } from "@/components/breadcrumb";
import { formatPrice, ORDER_STATUS_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/compte");
  const [profile, orders, count] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { name: true, firstName: true, lastName: true, email: true, phone: true, createdAt: true } }),
    prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.order.count({ where: { userId: user.id } }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8">
      <Breadcrumb items={[{ label: "Compte" }]} />
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-5">
          {profile && <span aria-hidden className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-ink text-3xl font-black text-white">{initials(profile)}</span>}
          <h1 className="display text-5xl sm:text-7xl md:text-9xl">Bonjour {profile ? namesOf(profile).first : ""}</h1>
        </div>
        <form action={logout}><button className="btn btn-ghost">Se déconnecter</button></form>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl bg-card border border-line p-6 md:col-span-1">
          <h2 className="font-bold">Mes informations</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-muted">E-mail</dt><dd className="font-semibold break-all">{profile?.email}</dd></div>
            <div><dt className="text-muted">Téléphone</dt><dd className="font-semibold">{profile?.phone ?? "—"}</dd></div>
          </dl>
          <Link href="/compte/parametres" className="mt-5 inline-block text-sm font-semibold underline underline-offset-4">Modifier mes informations →</Link>
        </div>
        <Link href="/commandes" className="group rounded-3xl bg-ink text-white p-6">
          <p className="text-white/60 text-sm">Mes commandes</p>
          <p className="display text-5xl sm:text-7xl mt-2">{count}</p>
          <p className="mt-2 font-semibold group-hover:underline underline-offset-4">Voir et suivre →</p>
        </Link>
        <Link href="/favoris" className="group rounded-3xl bg-card border border-line p-6 hover:border-ink">
          <p className="text-muted text-sm">Mes favoris</p>
          <p className="display text-5xl mt-2">Les pièces gardées</p>
          <p className="mt-2 font-semibold group-hover:underline underline-offset-4">Ouvrir →</p>
        </Link>
      </div>

      {orders.length > 0 && (
        <section className="mt-12">
          <h2 className="font-bold text-xl mb-4">Dernières commandes</h2>
          <ul className="divide-y divide-line border-y border-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/commande/${o.number}`} className="flex flex-wrap items-center justify-between gap-4 py-4 px-2 hover:bg-card rounded-lg">
                  <span className="font-semibold">{o.number}</span>
                  <span className="text-sm">{ORDER_STATUS_LABEL[o.status]}</span>
                  <span className="font-bold">{formatPrice(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href="/compte/parametres" className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-card p-6 md:p-8 hover:border-ink">
        <span>
          <span className="block text-lg font-bold">Paramètres du compte</span>
          <span className="text-sm text-muted">Prénom, nom, téléphone, adresse e-mail et mot de passe</span>
        </span>
        <span aria-hidden className="text-2xl">→</span>
      </Link>
    </div>
  );
}
