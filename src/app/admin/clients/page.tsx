import { prisma } from "@/lib/prisma";
import { formatPrice, formatDate } from "@/lib/format";
import { ResetPasswordButton } from "@/components/admin/reset-password-button";

export const dynamic = "force-dynamic";

export default async function AdminCustomers() {
  const users = await prisma.user.findMany({ where: { role: "CUSTOMER" }, orderBy: { createdAt: "desc" }, include: { orders: { where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } }, select: { total: true } } } });
  return (
    <div className="space-y-6">
      <h1 className="display text-5xl sm:text-6xl">Clients</h1>
      <p className="text-muted -mt-3">Un client a oublié son mot de passe ? Créez-lui un nouveau mot de passe et transmettez-le en boutique, par téléphone ou WhatsApp.</p>
      <div className="rounded-2xl bg-white border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted"><tr><th className="p-3">Nom</th><th className="p-3">Contact</th><th className="p-3">Inscrit le</th><th className="p-3">Commandes</th><th className="p-3 text-right">Total dépensé</th><th className="p-3">Mot de passe oublié</th></tr></thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3 font-semibold">{u.name}</td>
                <td className="p-3">{u.email}<div className="text-muted">{u.phone}</div></td>
                <td className="p-3">{formatDate(u.createdAt)}</td>
                <td className="p-3">{u.orders.length}</td>
                <td className="p-3 text-right font-semibold">{formatPrice(u.orders.reduce((n, o) => n + o.total, 0))}</td>
                <td className="p-3"><ResetPasswordButton userId={u.id} name={u.name} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p className="p-6 text-muted">Aucun client inscrit pour l&apos;instant.</p>}
      </div>
    </div>
  );
}
