"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { fullName } from "@/lib/names";

type State = { error?: string; done?: string } | null;

const phoneRe = /^(\+225)?\s?\d{2}(\s?\d{2}){4}$/;

/** Prénom, nom et téléphone. */
export async function updateProfile(_: State, form: FormData): Promise<State> {
  const session = await auth();
  if (!session?.user) return { error: "Reconnectez-vous." };
  const parsed = z.object({
    firstName: z.string().trim().min(1, "Indiquez votre prénom.").max(60, "Prénom trop long."),
    lastName: z.string().trim().min(1, "Indiquez votre nom.").max(60, "Nom trop long."),
    phone: z.string().trim().regex(phoneRe, "Numéro au format 07 00 00 00 00."),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { firstName, lastName, phone } = parsed.data;
  await prisma.user.update({ where: { id: session.user.id }, data: { firstName, lastName, name: fullName(firstName, lastName), phone } });
  revalidatePath("/", "layout");
  return { done: "Informations enregistrées." };
}

/** Adresse e-mail : le mot de passe actuel est demandé. */
export async function changeEmail(_: State, form: FormData): Promise<State> {
  const session = await auth();
  if (!session?.user) return { error: "Reconnectez-vous." };
  const parsed = z.object({
    email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
    current: z.string().min(1, "Indiquez votre mot de passe actuel."),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const limit = await rateLimit(`email-change:${session.user.id}`, 10, 3600);
  if (!limit.ok) return { error: `Trop d'essais. Réessayez dans ${limit.retryInMinutes} min.` };

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !(await bcrypt.compare(parsed.data.current, user.passwordHash))) return { error: "Mot de passe actuel incorrect." };
  if (parsed.data.email === user.email) return { error: "C'est déjà votre adresse." };
  if (await prisma.user.findUnique({ where: { email: parsed.data.email } })) return { error: "Cette adresse est déjà utilisée par un autre compte." };
  await prisma.user.update({ where: { id: user.id }, data: { email: parsed.data.email } });
  revalidatePath("/", "layout");
  return { done: "Adresse e-mail changée. Utilisez-la pour vos prochaines connexions." };
}

/**
 * Suppression du compte (droit de suppression, loi n° 2013-450). Le mot de passe est demandé.
 * Les avis sont supprimés ; les commandes restent pour la comptabilité mais ne sont plus rattachées au compte.
 */
export async function deleteAccount(_: State, form: FormData): Promise<State> {
  const session = await auth();
  if (!session?.user) return { error: "Reconnectez-vous." };
  if (form.get("confirm") !== "SUPPRIMER") return { error: "Écrivez SUPPRIMER en majuscules pour confirmer." };
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !(await bcrypt.compare(String(form.get("current") ?? ""), user.passwordHash))) return { error: "Mot de passe incorrect." };
  if (user.role === "ADMIN" && (await prisma.user.count({ where: { role: "ADMIN" } })) <= 1) {
    return { error: "C'est le seul compte administrateur : créez d'abord un autre administrateur." };
  }
  await prisma.$transaction([
    prisma.order.updateMany({ where: { userId: user.id }, data: { userId: null } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  const { signOut } = await import("@/lib/auth");
  await signOut({ redirectTo: "/?compte=supprime" });
  return null;
}
