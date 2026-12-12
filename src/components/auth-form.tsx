"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/app/actions/auth";

export function AuthForm({ mode, callbackUrl }: { mode: "login" | "register"; callbackUrl?: string }) {
  const [state, action, pending] = useActionState(mode === "login" ? login : register, null);
  const cb = callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : "";
  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/compte"} />
      {mode === "register" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="firstName">Prénom</label><input id="firstName" name="firstName" required autoComplete="given-name" className="field" /></div>
            <div><label className="label" htmlFor="lastName">Nom</label><input id="lastName" name="lastName" required autoComplete="family-name" className="field" /></div>
          </div>
          <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" type="tel" required placeholder="07 00 00 00 00" autoComplete="tel" className="field" /></div>
        </>
      )}
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" className="field" /></div>
      <div>
        <label className="label" htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" required minLength={mode === "register" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} className="field" />
        {mode === "register" && <p className="mt-1 text-sm text-muted">8 caractères minimum.</p>}
        {mode === "login" && (
          <p className="mt-2 text-right text-sm text-muted">Mot de passe oublié ? <Link href="/magasins" className="font-semibold text-ink underline underline-offset-4">Contactez une boutique</Link></p>
        )}
      </div>
      {state?.error && <p role="alert" className="text-danger font-semibold text-sm">{state.error}</p>}
      {mode === "register" && (
        <p className="text-xs text-muted">
          En créant un compte, vous acceptez que BOBSPORT utilise ces informations pour gérer vos commandes, comme expliqué dans la{" "}
          <Link href="/confidentialite" className="underline underline-offset-2">politique de confidentialité</Link>.
        </p>
      )}
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Un instant…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
      </button>
      <p className="text-center text-sm">
        {mode === "login" ? (
          <>Pas encore de compte ? <Link href={`/inscription${cb}`} className="font-semibold underline underline-offset-4">Créer un compte</Link></>
        ) : (
          <>Déjà un compte ? <Link href={`/connexion${cb}`} className="font-semibold underline underline-offset-4">Se connecter</Link></>
        )}
      </p>
    </form>
  );
}
