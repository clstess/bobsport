import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { StaffManager } from "@/components/admin/staff-manager";

export const metadata: Metadata = { title: "Personnel" };
export const dynamic = "force-dynamic";

export default async function PersonnelPage() {
  const me = await requireAdmin();
  const team = await prisma.user.findMany({
    where: { role: { in: ["ADMIN", "STAFF"] } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
  });
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="display text-5xl sm:text-6xl">Personnel</h1>
        <p className="text-muted mt-2 max-w-2xl">
          Le personnel a accès à toute la gestion (commandes, produits, photos, pubs, catégories, boutiques, clients),
          sauf au tableau de bord (chiffre d&apos;affaires, statistiques) et à cette page.
        </p>
      </div>
      <StaffManager
        meId={me.id}
        team={team.map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: String(u.role), since: formatDate(u.createdAt) }))}
      />
    </div>
  );
}
