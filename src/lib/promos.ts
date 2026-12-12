import { prisma } from "./prisma";
import { readSettings, type Placement, type SiteSettings } from "./site-settings";

/** Pubs actives d'un emplacement, dans l'ordre réglé, en respectant les dates de début et de fin. */
export async function getPromos(placement: Placement) {
  const now = new Date();
  try {
    return await prisma.promo.findMany({
      where: {
        placement, active: true,
        AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
      },
      orderBy: { position: "asc" },
    });
  } catch {
    return []; // base pas encore à jour (npx prisma db push) : le site reste affiché
  }
}

export async function getSettings(): Promise<SiteSettings> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: "site" } });
    return readSettings(row?.value);
  } catch {
    return readSettings(null);
  }
}
