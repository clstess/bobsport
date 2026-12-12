import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/breadcrumb";
import { formatPrice, formatDate, ORDER_STATUS_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "Mes commandes", robots: { index: false } };

export default async function OrdersPage() {
  const user = await requireUser("/commandes");
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { items: { select: { name: true, quantity: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 pt-8">
      <Breadcrumb items={[{ label: "Compte", href: "/compte" }, { label: "Mes commandes" }]} />
      <h1 className="display text-5xl sm:text-7xl md:text-9xl mt-8">Mes commandes</h1>
      {orders.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-card border border-line p-10">
          <p className="text-xl font-semibold">Vous n&apos;avez pas encore passé de commande.</p>
          <Link href="/boutique" className="btn btn-dark mt-6">Voir la boutique</Link>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/commande/${o.number}`} className="block rounded-2xl bg-card border border-line p-5 hover:border-ink">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-bold">{o.number}</span>
                  <span className="rounded-full bg-paper px-3 py-1 text-sm font-semibold">{ORDER_STATUS_LABEL[o.status]}</span>
                </div>
                <p className="mt-2 text-muted text-sm">{formatDate(o.createdAt)} · {o.deliveryMethod === "RETRAIT" ? "Retrait en boutique" : "Livraison"}</p>
                <p className="mt-2 text-sm">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
                <p className="mt-2 font-bold">{formatPrice(o.total)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
