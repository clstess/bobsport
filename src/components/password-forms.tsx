"use client";
import { useActionState } from "react";
import { changePassword } from "@/app/actions/password";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="space-y-4 max-w-md">
      <div><label className="label" htmlFor="current">Mot de passe actuel</label><input id="current" name="current" type="password" required autoComplete="current-password" className="field" /></div>
      <div><label className="label" htmlFor="new-password">Nouveau mot de passe</label><input id="new-password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" /></div>
      <div><label className="label" htmlFor="confirm-password">Confirmer</label><input id="confirm-password" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" /></div>
      {state?.error && <p role="alert" className="text-danger font-semibold text-sm">{state.error}</p>}
      {state && "done" in state && state.done && <p role="status" className="text-ok font-semibold text-sm">Mot de passe changé.</p>}
      <button className="btn btn-dark" disabled={pending}>{pending ? "Un instant…" : "Changer le mot de passe"}</button>
    </form>
  );
}
