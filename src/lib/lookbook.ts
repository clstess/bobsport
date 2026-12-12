import { prisma } from "./prisma";
import { DEFAULT_LOOKS, readLooks, type LookData } from "./lookbook-data";

/** Looks enregistrés dans l'admin, ou les looks par défaut. */
export async function getLookbook(): Promise<{ looks: LookData[]; custom: boolean }> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: "lookbook" } });
    const looks = readLooks(row?.value);
    if (looks && looks.length) return { looks, custom: true };
  } catch {
    // base pas encore à jour : on garde les looks par défaut
  }
  return { looks: DEFAULT_LOOKS, custom: false };
}
