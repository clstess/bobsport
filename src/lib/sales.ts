import { prisma } from "./prisma";

const PAID = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

/** Nombre d'articles vendus (commandes payées) par produit. */
export async function getSoldCounts(productIds?: string[]) {
  const rows = await prisma.orderItem.groupBy({
    by: ["productId"],
    _sum: { quantity: true },
    where: { order: { status: { in: [...PAID] } }, ...(productIds && { productId: { in: productIds } }) },
  });
  return new Map(rows.map((r) => [r.productId, r._sum.quantity ?? 0]));
}

/** Les produits les plus vendus, du plus au moins vendu. */
export async function getTrendingIds(take = 12) {
  const rows = await prisma.orderItem.groupBy({
    by: ["productId"],
    _sum: { quantity: true },
    where: { order: { status: { in: [...PAID] } }, product: { active: true } },
    orderBy: { _sum: { quantity: "desc" } },
    take,
  });
  return rows.map((r) => r.productId);
}
