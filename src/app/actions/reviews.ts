"use server";
import { rateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  productId: z.string().min(1),
  slug: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Votre avis est trop court.").max(1000),
});

export async function submitReview(_: unknown, form: FormData) {
  const session = await auth();
  if (!session?.user) return { error: "Connectez-vous pour publier un avis." };
  const limit = await rateLimit(`review:${session.user.id}`, 10, 3600);
  if (!limit.ok) return { error: `Trop d'avis en peu de temps. Réessayez dans ${limit.retryInMinutes} min.` };
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { productId, slug, rating, comment } = parsed.data;
  await prisma.review.upsert({
    where: { productId_userId: { productId, userId: session.user.id } },
    update: { rating, comment },
    create: { productId, userId: session.user.id, rating, comment },
  });
  revalidatePath(`/produit/${slug}`);
  return { ok: true };
}
