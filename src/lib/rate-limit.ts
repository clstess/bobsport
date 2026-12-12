import { headers } from "next/headers";
import { prisma } from "./prisma";

/**
 * Compteur anti-abus stocké en base (fonctionne aussi sur Vercel, où la mémoire n'est pas partagée).
 * Renvoie ok=false quand la limite est atteinte, avec le nombre de minutes avant de réessayer.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<{ ok: boolean; retryInMinutes: number }> {
  const now = new Date();
  try {
    const row = await prisma.rateLimit.findUnique({ where: { key } });
    if (!row || row.resetAt <= now) {
      await prisma.rateLimit.upsert({
        where: { key },
        update: { count: 1, resetAt: new Date(now.getTime() + windowSeconds * 1000) },
        create: { key, count: 1, resetAt: new Date(now.getTime() + windowSeconds * 1000) },
      });
      return { ok: true, retryInMinutes: 0 };
    }
    const retryInMinutes = Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 60000));
    if (row.count >= limit) return { ok: false, retryInMinutes };
    await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
    return { ok: true, retryInMinutes: 0 };
  } catch (e) {
    console.error("[anti-abus] compteur indisponible", e);
    return { ok: true, retryInMinutes: 0 }; // ne bloque jamais le site si la table manque
  }
}

/** Remet un compteur à zéro (ex. après une connexion réussie). */
export async function resetRateLimit(key: string) {
  await prisma.rateLimit.delete({ where: { key } }).catch(() => {});
}

/** Adresse IP du visiteur (derrière Vercel ou un proxy). */
export async function clientIp(req?: Request) {
  const h = req ? req.headers : await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "inconnue").trim();
}

/** Nettoyage occasionnel des compteurs expirés. */
export async function purgeRateLimits() {
  await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } }).catch(() => {});
}

/** Limite atteinte ? (sans compter une tentative de plus) */
export async function isRateLimited(key: string, limit: number) {
  try {
    const row = await prisma.rateLimit.findUnique({ where: { key } });
    return !!row && row.resetAt > new Date() && row.count >= limit;
  } catch {
    return false;
  }
}
