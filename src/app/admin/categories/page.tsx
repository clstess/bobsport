import { prisma } from "@/lib/prisma";
import { CategoryForm } from "@/components/admin/category-form";

export const dynamic = "force-dynamic";

export default async function AdminCategories() {
  const categories = await prisma.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="display text-5xl sm:text-6xl">Catégories</h1>
      <div className="space-y-3">
        {categories.map((c) => (
          <div key={c.id} className="rounded-2xl bg-white border border-line p-4">
            <p className="text-sm text-muted mb-2">{c._count.products} produits · /boutique/{c.slug}</p>
            <CategoryForm category={c} />
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white border-2 border-dashed border-line p-4">
        <h2 className="font-bold mb-3">Nouvelle catégorie</h2>
        <CategoryForm />
      </div>
    </div>
  );
}
