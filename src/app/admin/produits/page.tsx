import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { ToggleActive } from "@/components/admin/toggle-active";

export const dynamic = "force-dynamic";

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const products = await prisma.product.findMany({
    where: q ? { name: { contains: q, mode: "insensitive" } } : undefined,
    include: { category: true, variants: { select: { stock: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-5xl sm:text-6xl">Produits</h1>
        <Link href="/admin/produits/nouveau" className="btn btn-primary">Ajouter un produit</Link>
      </div>
      <form><input name="q" defaultValue={q} placeholder="Rechercher par nom" className="field max-w-sm" aria-label="Rechercher" /></form>
      <div className="rounded-2xl bg-white border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted"><tr>
            <th className="p-3">Produit</th><th className="p-3">Catégorie</th><th className="p-3">Prix</th><th className="p-3">Stock</th><th className="p-3">En ligne</th>
          </tr></thead>
          <tbody className="divide-y divide-line">
            {products.map((p) => {
              const stock = p.variants.reduce((n, v) => n + v.stock, 0);
              return (
                <tr key={p.id}>
                  <td className="p-3">
                    <Link href={`/admin/produits/${p.id}`} className="flex items-center gap-3 font-semibold hover:underline">
                      <span className="relative h-12 w-12 rounded-lg overflow-hidden bg-concrete shrink-0">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}</span>
                      {p.name}{p.featured && <span className="text-xs rounded-full bg-sun px-2 py-0.5">Mis en avant</span>}
                    </Link>
                  </td>
                  <td className="p-3">{p.category.name}</td>
                  <td className="p-3 whitespace-nowrap">{formatPrice(p.price)}</td>
                  <td className={`p-3 font-semibold ${stock === 0 ? "text-danger" : ""}`}>{stock}</td>
                  <td className="p-3"><ToggleActive id={p.id} active={p.active} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {products.length === 0 && <p className="p-6 text-muted">Aucun produit trouvé.</p>}
      </div>
    </div>
  );
}
