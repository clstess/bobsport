import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateOrderStatus } from "@/app/actions/admin";
import { formatPrice, formatDate, ORDER_STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true, payment: true, store: true, user: true } });
  if (!order) notFound();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-muted">{formatDate(order.createdAt)}</p>
        <h1 className="display text-5xl sm:text-6xl">{order.number}</h1>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl bg-white border border-line p-6">
          <h2 className="font-bold text-lg mb-4">Articles</h2>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              {order.items.map((i) => (
                <tr key={i.id}>
                  <td className="py-2">{i.name}<div className="text-muted">{i.color} · {i.size}</div></td>
                  <td className="py-2">×{i.quantity}</td>
                  <td className="py-2 text-right">{formatPrice(i.unitPrice * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-4 pt-4 border-t border-line space-y-1 text-sm">
            <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Livraison</dt><dd>{formatPrice(order.shippingFee)}</dd></div>
            <div className="flex justify-between font-bold text-base"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </section>
        <div className="space-y-6">
          <section className="rounded-2xl bg-white border border-line p-6">
            <h2 className="font-bold text-lg mb-4">Statut</h2>
            <form action={updateOrderStatus} className="flex gap-2">
              <input type="hidden" name="id" value={order.id} />
              <select name="status" defaultValue={order.status} className="field h-10!" aria-label="Statut de la commande">
                {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{k === "SHIPPED" && order.deliveryMethod === "RETRAIT" ? "Prête au retrait" : v}</option>
                ))}
              </select>
              <button className="btn btn-dark h-10!">Mettre à jour</button>
            </form>
            <p className="mt-3 text-sm text-muted">Annuler une commande payée remet les articles en stock. Le remboursement se fait depuis CinetPay.</p>
          </section>
          <section className="rounded-2xl bg-white border border-line p-6 text-sm space-y-1">
            <h2 className="font-bold text-lg mb-3">Client</h2>
            <p className="font-semibold">{order.customerName}{order.user && <span className="text-muted font-normal"> · compte client</span>}</p>
            <p><a href={`tel:${order.phone.replace(/\s/g, "")}`} className="underline">{order.phone}</a></p>
            <p>{order.email}</p>
            <p className="pt-3">{order.deliveryMethod === "RETRAIT" ? `Retrait : ${order.store?.name}` : `Livraison : ${order.address}, ${order.commune}, ${order.city}`}</p>
            {order.note && <p className="pt-3"><strong>Note :</strong> {order.note}</p>}
          </section>
          <section className="rounded-2xl bg-white border border-line p-6 text-sm space-y-1">
            <h2 className="font-bold text-lg mb-3">Paiement</h2>
            <p>Statut : <strong>{order.payment?.status === "ACCEPTED" ? "Accepté" : order.payment?.status === "REFUSED" ? "Refusé" : "En attente"}</strong></p>
            {order.payment?.method && <p>Moyen : {order.payment.method}</p>}
            <p className="text-muted break-all">Transaction : {order.payment?.transactionId}</p>
            <p>Statut commande : {ORDER_STATUS_LABEL[order.status]}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
