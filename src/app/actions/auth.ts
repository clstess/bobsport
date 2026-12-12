"use server";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signIn, signOut } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fullName } from "@/lib/names";

type State = { error?: string } | null;

const safeCallback = (url: unknown) => (typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/compte");

export async function login(_: State, form: FormData): Promise<State> {
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirectTo: safeCallback(form.get("callbackUrl")),
    });
    return null;
  } catch (e) {
    if (e instanceof AuthError) {
      if ((e as AuthError & { code?: string }).code === "trop_de_tentatives") {
        return { error: "Trop de tentatives de connexion. Réessayez dans 15 minutes, ou utilisez « Mot de passe oublié »." };
      }
      return { error: "E-mail ou mot de passe incorrect." };
    }
    throw e; // la redirection de Next.js passe par une exception
  }
}

const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Indiquez votre prénom.").max(60),
  lastName: z.string().trim().min(1, "Indiquez votre nom.").max(60),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  phone: z.string().trim().regex(/^(\+225)?\s?\d{2}(\s?\d{2}){4}$/, "Numéro au format 07 00 00 00 00."),
  password: z.string().min(8, "Le mot de passe doit faire au moins 8 caractères."),
});

export async function register(_: State, form: FormData): Promise<State> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { firstName, lastName, email, phone, password } = parsed.data;
  const name = fullName(firstName, lastName);

  const limit = await rateLimit(`register:${await clientIp()}`, 5, 3600);
  if (!limit.ok) return { error: `Trop de comptes créés depuis cette connexion. Réessayez dans ${limit.retryInMinutes} min.` };

  if (await prisma.user.findUnique({ where: { email } })) {
    return { error: "Un compte existe déjà avec cet e-mail. Connectez-vous." };
  }
  await prisma.user.create({ data: { name, firstName, lastName, email, phone, passwordHash: await bcrypt.hash(password, 10) } });

  await signIn("credentials", { email, password, redirectTo: safeCallback(form.get("callbackUrl")) });
  return null;
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}
