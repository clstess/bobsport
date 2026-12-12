import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { PhotosManager } from "@/components/admin/photos-manager";

export const metadata: Metadata = { title: "Photos & tailles" };
export const dynamic = "force-dynamic";

export default async function PhotosPage() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, images: true, displayScale: true, categoryId: true },
    }),
    prisma.category.findMany({ orderBy: { position: "asc" }, select: { id: true, name: true } }),
  ]);
  // Tri par rayon (ordre des catégories), puis par nom
  const rank = new Map<string, number>(categories.map((c, i) => [String(c.id), i]));
  products.sort((a, b) => (rank.get(String(a.categoryId)) ?? 99) - (rank.get(String(b.categoryId)) ?? 99));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black">Photos &amp; tailles</h1>
        <p className="text-muted mt-1 max-w-2xl">
          Retirez le fond de toutes les photos en une fois, et réglez la taille à laquelle chaque article apparaît dans la boutique.
        </p>
      </header>
      <PhotosManager products={products} categories={categories} cloudinary={cloudinaryEnabled()} />
    </div>
  );
}
