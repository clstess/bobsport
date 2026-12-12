import type { Prisma, Gender } from "@prisma/client";
import { prisma } from "./prisma";
import { GENDER_LABEL } from "./format";
import { getSoldCounts } from "./sales";
import { parseSmartQuery, type SmartQuery } from "./smart-search";

export const BUDGETS = {
  "moins-10000": { label: "Jusqu'à 10 000 FCFA", where: { lte: 10000 } },
  "10000-25000": { label: "10 000 à 25 000 FCFA", where: { gte: 10000, lte: 25000 } },
  "plus-25000": { label: "Plus de 25 000 FCFA", where: { gte: 25000 } },
} as const;

export const SORTS = {
  defaut: { label: "Par défaut", orderBy: [{ featured: "desc" }, { createdAt: "desc" }] },
  "prix-asc": { label: "Prix croissant", orderBy: [{ price: "asc" }] },
  "prix-desc": { label: "Prix décroissant", orderBy: [{ price: "desc" }] },
  nouveautes: { label: "Nouveautés", orderBy: [{ createdAt: "desc" }] },
  tendances: { label: "Tendances", orderBy: [{ orderItems: { _count: "desc" } }, { featured: "desc" }] },
} satisfies Record<string, { label: string; orderBy: Prisma.ProductOrderByWithRelationInput[] }>;

export type CatalogParams = { smart?: string; q?: string; budget?: string; tri?: string; genre?: string; promo?: string; page?: string; categorie?: string };

export const PAGE_SIZE = 24;

export async function getCatalog(sp: CatalogParams, categorySlug?: string) {
  const page = Math.max(1, Number(sp.page) || 1);
  const sort = (sp.tri && sp.tri in SORTS ? sp.tri : "defaut") as keyof typeof SORTS;
  const budget = sp.budget && sp.budget in BUDGETS ? BUDGETS[sp.budget as keyof typeof BUDGETS] : undefined;
  // Recherche intelligente : la phrase devient des filtres (rayon, genre, prix, promo) + mots-clés.
  const smart: SmartQuery | undefined = sp.smart === "1" && sp.q ? parseSmartQuery(sp.q) : undefined;
  const gender: Gender | undefined = sp.genre === "HOMME" ? "HOMME" : smart?.gender;
  const cat = categorySlug ?? sp.categorie ?? smart?.category;
  const price = {
    ...(budget?.where ?? {}),
    ...(smart?.min && { gte: smart.min }),
    ...(smart?.max && { lte: smart.max }),
  };
  const textMatch = (t: string): Prisma.ProductWhereInput => ({
    OR: [
      { name: { contains: t, mode: "insensitive" } },
      { description: { contains: t, mode: "insensitive" } },
      { brand: { contains: t, mode: "insensitive" } },
      { material: { contains: t, mode: "insensitive" } },
      { category: { name: { contains: t, mode: "insensitive" } } },
      { variants: { some: { color: { contains: t, mode: "insensitive" } } } },
    ],
  });

  const where: Prisma.ProductWhereInput = {
    active: true,
    ...(cat && { category: { slug: cat } }),
    ...(Object.keys(price).length > 0 && { price }),
    ...(gender && { gender: { in: [gender, "UNISEXE"] } }),
    ...((sp.promo === "1" || smart?.promo) && { compareAtPrice: { not: null } }),
    ...(smart ? smart.terms.length > 0 && { AND: smart.terms.map(textMatch) } : sp.q && textMatch(sp.q)),
    ...(smart?.size && { variants: { some: { size: { equals: smart.size, mode: "insensitive" }, stock: { gt: 0 } } } }),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true, variants: { select: { stock: true } } },
      orderBy: SORTS[sort].orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.product.count({ where }),
  ]);

  const sold = await getSoldCounts(products.map((p) => p.id));
  return {
    products: products.map((p) => ({ ...p, totalStock: p.variants.reduce((n, v) => n + v.stock, 0), sold: sold.get(p.id) ?? 0 })),
    total,
    smart,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}
