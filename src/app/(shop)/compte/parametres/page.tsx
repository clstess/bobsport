import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/breadcrumb";
import { ProfileForm, EmailForm, DeleteAccountForm } from "@/components/account-settings";
import { ChangePasswordForm } from "@/components/password-forms";
import { initials, namesOf } from "@/lib/names";

export const metadata: Metadata = { title: "Paramètres du compte", robots: { index: false } };

export default async function SettingsPage() {
  const session = await requireUser("/compte/parametres");
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { name: true, firstName: true, lastName: true, email: true, phone: true } });
  if (!user) return null;
  const { first, last } = namesOf(user);

  const sections = [
    { id: "informations", title: "Informations personnelles", hint: "Votre nom apparaît sur vos commandes et vos avis.", body: <ProfileForm firstName={first} lastName={last} phone={user.phone ?? ""} /> },
    { id: "email", title: "Adresse e-mail", hint: "Sert à vous connecter et à recevoir les confirmations de commande.", body: <EmailForm email={user.email} /> },
    { id: "mot-de-passe", title: "Mot de passe", hint: "8 caractères au moins. Mot de passe oublié ? Déconnectez-vous puis utilisez « Mot de passe oublié » sur la page de connexion.", body: <ChangePasswordForm /> },
    { id: "supprimer", title: "Supprimer mon compte", hint: "Votre droit à l'effacement de vos données (voir la politique de confidentialité).", body: <DeleteAccountForm /> },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pt-8">
      <Breadcrumb items={[{ label: "Compte", href: "/compte" }, { label: "Paramètres" }]} />
      <div className="mt-8 flex items-center gap-5">
        <span aria-hidden className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-ink text-3xl font-black text-white">{initials(user)}</span>
        <div className="min-w-0">
          <h1 className="display text-5xl sm:text-6xl md:text-7xl">Paramètres</h1>
          <p className="text-muted truncate">{user.name} · {user.email}</p>
        </div>
      </div>

      <nav aria-label="Sections" className="mt-8 flex flex-wrap gap-2">
        {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold hover:border-ink">{s.title}</a>)}
      </nav>

      <div className="mt-6 space-y-5">
        {sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`} className="scroll-mt-32 rounded-3xl border border-line bg-card p-6 md:p-8 grid gap-6 md:grid-cols-[220px_1fr]">
            <div>
              <h2 id={`${s.id}-t`} className="text-lg font-bold">{s.title}</h2>
              <p className="mt-1 text-sm text-muted">{s.hint}</p>
            </div>
            <div>{s.body}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
