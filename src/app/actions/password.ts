"use server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

type State = { error?: string; sent?: boolean } | null;


/** Changement de mot de passe depuis « Mon compte » (ancien mot de passe demandé). */
export async function changePassword(_: State, form: FormData): Promise<State & { done?: boolean }> {
  const { auth } = await import("@/lib/auth");
  const session = await auth();
  if (!session?.user) return { error: "Reconnectez-vous." };
  const current = String(form.get("current") ?? "");
  const parsed = z
    .object({ password: z.string().min(8, "Le nouveau mot de passe doit faire au moins 8 caractères."), confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "Les deux mots de passe ne sont pas identiques." })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const limit = await rateLimit(`pwd-change:${session.user.id}`, 10, 3600);
  if (!limit.ok) return { error: `Trop d'essais. Réessayez dans ${limit.retryInMinutes} min.` };
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Mot de passe actuel incorrect." };
  if (current === parsed.data.password) return { error: "Choisissez un mot de passe différent de l'actuel." };
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(parsed.data.password, 10) } });
  return { done: true };
}
