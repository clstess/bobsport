import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { StoresManager } from "@/components/admin/stores-manager";

export const metadata: Metadata = { title: "Boutiques" };
export const dynamic = "force-dynamic";

export default async function StoresAdmin() {
  const stores = await prisma.store.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }], include: { _count: { select: { orders: true } } } });
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black">Boutiques</h1>
        <p className="text-muted mt-1 max-w-2xl">Adresses, téléphones et horaires affichés sur la page « Nos boutiques », au retrait des commandes, dans le pied de page et dans les e-mails.</p>
      </header>
      <StoresManager stores={stores.map((s) => ({
        id: s.id, name: s.name, area: s.area, address: s.address, phone: s.phone, whatsapp: s.whatsapp ?? "", hours: s.hours,
        mapsUrl: s.mapsUrl ?? "", active: s.active, position: s.position, orders: s._count.orders,
      }))} />
    </div>
  );
}
