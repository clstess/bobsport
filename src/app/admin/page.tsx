import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDate, ORDER_STATUS_LABEL } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  await requireAdmin(); // le personnel n'a pas accès au tableau de bord : renvoyé vers les commandes
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const paidStatuses = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;
  const [revenue, ordersCount, toProcess, customers, lowStock, recent, top] = await Promise.all([
    prisma.order.aggregate({ _sum: { total: true }, where: { status: { in: [...paidStatuses] }, createdAt: { gte: since } } }),
    prisma.order.count({ where: { status: { in: [...paidStatuses] }, createdAt: { gte: since } } }),
    prisma.order.count({ where: { status: { in: ["PAID", "PROCESSING"] } } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.variant.findMany({ where: { stock: { lte: 3 }, product: { active: true } }, include: { product: true }, orderBy: { stock: "asc" }, take: 8 }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.orderItem.groupBy({ by: ["name"], _sum: { quantity: true }, where: { order: { status: { in: [...paidStatuses] } } }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
  ]);
  const avg = ordersCount ? Math.round((revenue._sum.total ?? 0) / ordersCount) : 0;

  const stats = [
    ["Chiffre d'affaires, 30 jours", formatPrice(revenue._sum.total ?? 0)],
    ["Commandes payées, 30 jours", String(ordersCount)],
    ["Panier moyen", formatPrice(avg)],
    ["Commandes à traiter", String(toProcess)],
    ["Clients inscrits", String(customers)],
  ];

  return (
    <div className="space-y-10">
      <h1 className="display text-5xl sm:text-6xl">Tableau de bord</h1>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-5 border border-line">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="mt-2 text-2xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl bg-white p-6 border border-line">
          <div className="flex justify-between mb-4"><h2 className="font-bold text-lg">Dernières commandes</h2><Link href="/admin/commandes" className="underline text-sm">Toutes</Link></div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              {recent.map((o) => (
                <tr key={o.id}>
                  <td className="py-2"><Link href={`/admin/commandes/${o.id}`} className="font-semibold underline-offset-4 hover:underline">{o.number}</Link><div className="text-muted">{o.customerName}</div></td>
                  <td className="py-2 text-muted">{formatDate(o.createdAt)}</td>
                  <td className="py-2">{ORDER_STATUS_LABEL[o.status]}</td>
                  <td className="py-2 text-right font-semibold">{formatPrice(o.total)}</td>
                </tr>
              ))}
              {recent.length === 0 && <tr><td className="py-4 text-muted">Aucune commande pour l&apos;instant.</td></tr>}
            </tbody>
          </table>
        </section>
        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-6 border border-line">
            <h2 className="font-bold text-lg mb-4">Stock faible</h2>
            <ul className="space-y-2 text-sm">
              {lowStock.map((v) => (
                <li key={v.id} className="flex justify-between gap-3">
                  <Link href={`/admin/produits/${v.productId}`} className="hover:underline">{v.product.name} <span className="text-muted">({v.size}, {v.color})</span></Link>
                  <span className={`font-bold ${v.stock === 0 ? "text-danger" : ""}`}>{v.stock}</span>
                </li>
              ))}
              {lowStock.length === 0 && <li className="text-muted">Tous les stocks sont au-dessus de 3.</li>}
            </ul>
          </section>
          <section className="rounded-2xl bg-white p-6 border border-line">
            <h2 className="font-bold text-lg mb-4">Meilleures ventes</h2>
            <ol className="space-y-2 text-sm list-decimal list-inside">
              {top.map((t) => <li key={t.name}>{t.name} <span className="text-muted">— {t._sum.quantity} vendus</span></li>)}
              {top.length === 0 && <li className="list-none text-muted">Pas encore de ventes.</li>}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
