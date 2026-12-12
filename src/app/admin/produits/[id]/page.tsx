import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/admin/product-form";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { variants: { orderBy: [{ color: "asc" }, { size: "asc" }] } } }),
    prisma.category.findMany({ orderBy: { position: "asc" } }),
  ]);
  if (!product) notFound();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-5xl sm:text-6xl">{product.name}</h1>
        <Link href={`/produit/${product.slug}`} target="_blank" className="underline">Voir sur le site</Link>
      </div>
      <ProductForm categories={categories} product={{ ...product, variants: product.variants.map(({ id, size, color, sku, stock }) => ({ id, size, color, sku, stock })) }} />
    </div>
  );
}
