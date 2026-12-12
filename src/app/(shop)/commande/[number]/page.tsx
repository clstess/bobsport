import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDate, ORDER_STATUS_LABEL } from "@/lib/format";
import { ClearCart } from "@/components/clear-cart";
import { TrackPurchase } from "@/components/track-purchase";
import { RetryPayment } from "@/components/retry-payment";

export const metadata: Metadata = { title: "Suivi de commande", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ number }, { t }, session] = await Promise.all([params, searchParams, auth()]);
  const order = await prisma.order.findUnique({ where: { number }, include: { items: true, payment: true, store: true } });
  if (!order) notFound();

  const allowed =
    (t && order.payment?.transactionId === t) ||
    (session?.user && (session.user.id === order.userId || (session.user.role === "ADMIN" || session.user.role === "STAFF")));
  if (!allowed) notFound();

  const paid = order.status !== "PENDING" && order.status !== "CANCELLED";
  const refused = order.payment?.status === "REFUSED";

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      {paid && <ClearCart />}
      {paid && <TrackPurchase number={order.number} total={order.total} items={order.items.map((i) => ({ name: i.name, quantity: i.quantity, price: i.unitPrice }))} />}
      <p className="text-muted">Commande {order.number} · {formatDate(order.createdAt)}</p>
      <h1 className="display text-5xl sm:text-6xl md:text-8xl mt-2">
        {paid ? "Merci, c'est payé." : refused ? "Paiement refusé." : "Paiement en attente."}
      </h1>
      <p className="mt-4 text-lg max-w-prose">
        {paid
          ? order.deliveryMethod === "RETRAIT"
            ? `Votre commande sera prête sous 24 h à ${order.store?.name}. Présentez le numéro ${order.number} en boutique.`
            : `Nous préparons votre commande. Un livreur vous appellera au ${order.phone} avant de passer.`
          : refused
            ? "Le paiement Mobile Money n'a pas abouti. Vérifiez votre solde puis réessayez."
            : "Nous n'avons pas encore reçu la confirmation de CinetPay. Rafraîchissez cette page dans quelques instants."}
      </p>
      {!paid && order.payment?.paymentUrl && <RetryPayment url={order.payment.paymentUrl} />}

      <div className="mt-10 rounded-3xl bg-card p-6">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg">Détail</h2>
          <span className="rounded-full bg-ink text-white px-3 py-1 text-sm font-semibold">{ORDER_STATUS_LABEL[order.status]}</span>
        </div>
        <ul className="mt-4 divide-y divide-line">
          {order.items.map((i) => (
            <li key={i.id} className="py-3 flex gap-4 items-center">
              <div className="relative h-16 w-16 rounded-lg overflow-hidden bg-white shrink-0">
                {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{i.name}</p>
                <p className="text-sm text-muted">{i.color} · {i.size} · ×{i.quantity}</p>
              </div>
              <span className="font-semibold">{formatPrice(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 pt-4 border-t border-line space-y-1">
          <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>{order.deliveryMethod === "RETRAIT" ? "Retrait en boutique" : "Livraison"}</dt><dd>{order.deliveryMethod === "RETRAIT" ? "Gratuit" : formatPrice(order.shippingFee)}</dd></div>
          <div className="flex justify-between font-bold text-lg"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
        <p className="mt-4 text-sm">
          {order.deliveryMethod === "RETRAIT" ? `Retrait : ${order.store?.name} (${order.store?.area})` : `Livraison : ${order.address}, ${order.commune}, ${order.city}`}
        </p>
      </div>
      <div className="mt-8 flex gap-3">
        <Link href="/boutique" className="btn btn-dark">Continuer mes achats</Link>
        {session?.user && <Link href="/commandes" className="btn btn-ghost">Mes commandes</Link>}
      </div>
    </div>
  );
}
