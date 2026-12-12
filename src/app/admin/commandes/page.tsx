import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDate, ORDER_STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ statut?: string; q?: string }> }) {
  const { statut, q } = await searchParams;
  const status = statut && statut in ORDER_STATUS_LABEL ? (statut as OrderStatus) : undefined;
  const where: Prisma.OrderWhereInput = {
    ...(status && { status }),
    ...(q && { OR: [{ number: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] }),
  };
  const orders = await prisma.order.findMany({ where, include: { payment: true }, orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <div className="space-y-6">
      <h1 className="display text-5xl sm:text-6xl">Commandes</h1>
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/commandes" className={`rounded-full px-4 py-2 text-sm font-semibold ${!status ? "bg-ink text-white" : "bg-white border border-line"}`}>Toutes</Link>
        {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => (
          <Link key={k} href={`/admin/commandes?statut=${k}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${status === k ? "bg-ink text-white" : "bg-white border border-line"}`}>{v}</Link>
        ))}
      </div>
      <form>{status && <input type="hidden" name="statut" value={status} />}<input name="q" defaultValue={q} placeholder="N° de commande, nom ou téléphone" className="field max-w-sm" aria-label="Rechercher" /></form>
      <div className="rounded-2xl bg-white border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted"><tr><th className="p-3">Commande</th><th className="p-3">Client</th><th className="p-3">Mode</th><th className="p-3">Paiement</th><th className="p-3">Statut</th><th className="p-3 text-right">Total</th></tr></thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3"><Link href={`/admin/commandes/${o.id}`} className="font-semibold hover:underline">{o.number}</Link><div className="text-muted">{formatDate(o.createdAt)}</div></td>
                <td className="p-3">{o.customerName}<div className="text-muted">{o.phone}</div></td>
                <td className="p-3">{o.deliveryMethod === "RETRAIT" ? "Retrait" : "Livraison"}</td>
                <td className="p-3">{o.payment?.status === "ACCEPTED" ? `Payé${o.payment.method ? ` (${o.payment.method})` : ""}` : o.payment?.status === "REFUSED" ? "Refusé" : "En attente"}</td>
                <td className="p-3">{ORDER_STATUS_LABEL[o.status]}</td>
                <td className="p-3 text-right font-semibold whitespace-nowrap">{formatPrice(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="p-6 text-muted">Aucune commande.</p>}
      </div>
    </div>
  );
}
