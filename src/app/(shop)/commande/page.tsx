import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CheckoutForm } from "@/components/checkout-form";
import { SHIPPING_ZONES } from "@/lib/shipping";
import { isSimulation } from "@/lib/cinetpay";

export const metadata: Metadata = { title: "Commande" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const session = await auth();
  const [stores, user] = await Promise.all([
    prisma.store.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { name: "asc" }] }),
    session?.user ? prisma.user.findUnique({ where: { id: session.user.id }, select: { name: true, email: true, phone: true } }) : null,
  ]);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10">
      <h1 className="display text-5xl sm:text-7xl md:text-9xl">Commande</h1>
      {isSimulation() && (
        <p className="mt-4 rounded-2xl bg-sun px-5 py-3 font-semibold">Mode simulation : aucun vrai paiement ne sera débité. Renseignez vos clés CinetPay pour passer en production.</p>
      )}
      <CheckoutForm
        stores={stores.map((s) => ({ id: s.id, name: s.name, area: s.area }))}
        zones={SHIPPING_ZONES}
        defaults={{ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "" }}
        loggedIn={!!session?.user}
      />
    </div>
  );
}
