"use client";
import { useActionState } from "react";
import { changeEmail, deleteAccount, updateProfile } from "@/app/actions/account";

const Msg = ({ s }: { s: { error?: string; done?: string } | null }) =>
  s?.error ? <p role="alert" className="text-sm font-semibold text-danger">{s.error}</p>
  : s?.done ? <p role="status" className="text-sm font-semibold text-ok">{s.done}</p> : null;

export function ProfileForm({ firstName, lastName, phone }: { firstName: string; lastName: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="p-first">Prénom</label><input id="p-first" name="firstName" required maxLength={60} defaultValue={firstName} autoComplete="given-name" className="field" /></div>
        <div><label className="label" htmlFor="p-last">Nom</label><input id="p-last" name="lastName" required maxLength={60} defaultValue={lastName} autoComplete="family-name" className="field" /></div>
      </div>
      <div className="max-w-sm">
        <label className="label" htmlFor="p-phone">Téléphone</label>
        <input id="p-phone" name="phone" type="tel" required defaultValue={phone} placeholder="07 00 00 00 00" autoComplete="tel" className="field" />
        <p className="mt-1 text-xs text-muted">Le livreur vous appelle sur ce numéro.</p>
      </div>
      <Msg s={state} />
      <button className="btn btn-dark" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(changeEmail, null);
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-muted">Adresse actuelle : <strong className="text-ink break-all">{email}</strong></p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="e-new">Nouvelle adresse e-mail</label><input id="e-new" name="email" type="email" required autoComplete="email" className="field" /></div>
        <div><label className="label" htmlFor="e-pwd">Mot de passe actuel</label><input id="e-pwd" name="current" type="password" required autoComplete="current-password" className="field" /></div>
      </div>
      <Msg s={state} />
      <button className="btn btn-dark" disabled={pending}>{pending ? "Un instant…" : "Changer l'adresse"}</button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, null);
  return (
    <form action={action} className="space-y-4" onSubmit={(e) => { if (!confirm("Supprimer définitivement votre compte ? Cette action est irréversible.")) e.preventDefault(); }}>
      <ul className="list-disc pl-5 text-sm text-muted space-y-1">
        <li>Vos informations, vos favoris enregistrés et vos avis sont effacés.</li>
        <li>Vos commandes passées restent dans nos registres comptables, mais ne sont plus liées à un compte.</li>
        <li>C&apos;est définitif : pour commander à nouveau, il faudra créer un nouveau compte.</li>
      </ul>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="d-pwd">Mot de passe</label><input id="d-pwd" name="current" type="password" required autoComplete="current-password" className="field" /></div>
        <div><label className="label" htmlFor="d-ok">Écrivez SUPPRIMER</label><input id="d-ok" name="confirm" required autoComplete="off" className="field" /></div>
      </div>
      <Msg s={state} />
      <button className="btn border-2 border-danger text-danger hover:bg-danger hover:text-white" disabled={pending}>{pending ? "Suppression…" : "Supprimer mon compte"}</button>
    </form>
  );
}
