import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import { isRateLimited, rateLimit, resetRateLimit } from "./rate-limit";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "./prisma";

export type Role = "CUSTOMER" | "STAFF" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
  }
}

/** Trop d'échecs de connexion : le compte (ou l'adresse IP) est bloqué 15 minutes. */
export class TooManyAttempts extends CredentialsSignin {
  code = "trop_de_tentatives";
}
const LOGIN_WINDOW = 15 * 60;
const MAX_PER_EMAIL = 8;
const MAX_PER_IP = 30;

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/connexion" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const email = parsed.data.email.toLowerCase();
        const ip = (request?.headers?.get("x-forwarded-for")?.split(",")[0] ?? request?.headers?.get("x-real-ip") ?? "inconnue").trim();
        const kEmail = `login:${email}`, kIp = `login-ip:${ip}`;
        if ((await isRateLimited(kEmail, MAX_PER_EMAIL)) || (await isRateLimited(kIp, MAX_PER_IP))) throw new TooManyAttempts();

        const user = await prisma.user.findUnique({ where: { email } });
        // Comparaison même sans compte : la durée de réponse ne révèle pas si l'e-mail existe.
        const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? "$2a$10$CwTycUXWue0Thq9StjUM0uJ8DPLKXt1FYlwYpaW1Bq5V7yD0bnRqe");
        if (!user || !ok) {
          await Promise.all([rateLimit(kEmail, MAX_PER_EMAIL + 1, LOGIN_WINDOW), rateLimit(kIp, MAX_PER_IP + 1, LOGIN_WINDOW)]);
          return null;
        }
        await resetRateLimit(kEmail);
        const authUser = { id: user.id, name: user.name, email: user.email, role: user.role };
        return authUser;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "CUSTOMER";
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = (token.role as Role) ?? "CUSTOMER";
      return session;
    },
  },
});

/** À utiliser dans les pages/actions réservées aux clients connectés. */
export async function requireUser(callbackUrl = "/compte") {
  const session = await auth();
  if (!session?.user) redirect(`/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return session.user;
}

/**
 * Rôle lu dans la base à chaque appel (et non dans le jeton de session) :
 * si un administrateur retire l'accès d'un membre du personnel, c'est immédiat.
 */
async function currentRole(callbackUrl: string) {
  const session = await auth();
  if (!session?.user) redirect(`/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  const row = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true, email: true } });
  if (!row) redirect("/connexion");
  return { ...session.user, email: row.email, role: row.role as Role };
}

/** Pages et actions de l'espace de gestion : administrateurs ET personnel. */
export async function requireStaff() {
  const user = await currentRole("/admin");
  if (user.role !== "ADMIN" && user.role !== "STAFF") redirect("/");
  return user;
}

/** Réservé aux administrateurs : tableau de bord et gestion du personnel. Le personnel est renvoyé vers les commandes. */
export async function requireAdmin() {
  const user = await currentRole("/admin");
  if (user.role === "STAFF") redirect("/admin/commandes");
  if (user.role !== "ADMIN") redirect("/");
  return user;
}

/** Pour les routes API : rôle du visiteur connecté, lu dans la base (null si non connecté). */
export async function sessionRole(): Promise<Role | null> {
  const session = await auth();
  if (!session?.user) return null;
  const row = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
  return (row?.role as Role) ?? null;
}

export const isStaffRole = (r?: string | null) => r === "ADMIN" || r === "STAFF";
