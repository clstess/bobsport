"use client";
/**
 * Choix du visiteur sur les cookies de mesure d'audience. Gardé 6 mois, puis redemandé.
 * Les cookies indispensables (connexion, panier, favoris) ne dépendent pas de ce choix.
 */
export type Consent = "accepted" | "refused";
const KEY = "bobsport-cookies";
const SIX_MONTHS = 1000 * 60 * 60 * 24 * 182;
export const CONSENT_EVENT = "bobsport:consent";
export const OPEN_EVENT = "bobsport:cookies-ouvrir";

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { v, t } = JSON.parse(raw) as { v: Consent; t: number };
    if (Date.now() - t > SIX_MONTHS) return null;
    return v === "accepted" || v === "refused" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(v: Consent) {
  try { localStorage.setItem(KEY, JSON.stringify({ v, t: Date.now() })); } catch {}
  if (v === "refused") {
    // Retire les cookies de mesure déjà posés (Google Analytics : _ga, _ga_XXXX)
    for (const c of document.cookie.split(";")) {
      const name = c.split("=")[0].trim();
      if (name.startsWith("_ga")) {
        const host = location.hostname;
        for (const domain of ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`]) {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ""}`;
        }
      }
    }
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: v }));
}

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_EVENT));
