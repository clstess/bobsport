"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OPEN_EVENT, readConsent, saveConsent, type Consent } from "@/lib/consent";

/**
 * Bandeau cookies : apparaît tant que le visiteur n'a pas choisi (puis tous les 6 mois).
 * « Refuser » et « Accepter » ont le même poids. Rouvrable depuis « Gérer les cookies » en pied de page.
 */
export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Consent | null>(null);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const c = readConsent();
    setCurrent(c);
    if (!c) setOpen(true);
    const reopen = () => { setCurrent(readConsent()); setOpen(true); setTimeout(() => first.current?.focus(), 50); };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  if (!open) return null;
  const choose = (v: Consent) => { saveConsent(v); setCurrent(v); setOpen(false); };

  return (
    <div role="dialog" aria-modal="false" aria-labelledby="cookies-titre" aria-describedby="cookies-texte"
      className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-xl rounded-2xl border border-line bg-card p-5 text-ink shadow-[0_24px_60px_-12px_rgba(0,0,0,.45)] motion-safe:animate-[nav-drop_.3s_ease-out] sm:left-5 sm:right-auto sm:bottom-5 sm:mx-0">
      <h2 id="cookies-titre" className="font-bold">Cookies</h2>
      <p id="cookies-texte" className="mt-2 text-sm text-muted">
        BOBSPORT utilise des cookies indispensables au fonctionnement du site (connexion, panier, favoris).
        Avec votre accord, nous utilisons aussi des cookies de mesure d&apos;audience pour savoir quelles pages sont consultées et améliorer la boutique.
        Vous pouvez changer d&apos;avis à tout moment avec « Gérer les cookies », en bas de chaque page.
        {" "}<Link href="/confidentialite#cookies" className="font-semibold text-ink underline underline-offset-2">En savoir plus</Link>
      </p>
      {current && <p className="mt-2 text-xs text-muted">Choix actuel : {current === "accepted" ? "mesure d'audience acceptée" : "mesure d'audience refusée"}.</p>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button ref={first} type="button" onClick={() => choose("refused")} className="btn btn-ghost h-11! border border-ink">Refuser</button>
        <button type="button" onClick={() => choose("accepted")} className="btn btn-dark h-11!">Accepter</button>
      </div>
    </div>
  );
}

/** Lien du pied de page pour revoir son choix. */
export function CookieSettingsButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Gérer les cookies
    </button>
  );
}
