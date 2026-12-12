import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Plan du site pour Google : pages publiques, rayons et produits en vente. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site();
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ select: { slug: true } }).catch(() => []),
    prisma.product.findMany({ where: { active: true }, select: { slug: true, updatedAt: true, images: true } }).catch(() => []),
  ]);
  const pages = ["", "/boutique", "/collection", "/magasins", "/conditions", "/mentions-legales", "/confidentialite"].map((p) => ({
    url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7,
  }));
  return [
    ...pages,
    ...categories.map((c) => ({ url: `${base}/boutique/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map((p) => ({
      url: `${base}/produit/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.6,
      images: p.images.filter((i) => /^https:\/\//.test(i)).slice(0, 3),
    })),
  ];
}
