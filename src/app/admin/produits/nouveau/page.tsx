import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/admin/product-form";

export default async function NewProduct() {
  const categories = await prisma.category.findMany({ orderBy: { position: "asc" } });
  return (
    <div className="space-y-6">
      <h1 className="display text-5xl sm:text-6xl">Nouveau produit</h1>
      <ProductForm categories={categories} />
    </div>
  );
}
