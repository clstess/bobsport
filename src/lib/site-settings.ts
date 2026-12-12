/** Réglages du site modifiables dans Admin → Pubs & bannières (partagé serveur / navigateur). */
import { TRUST } from "./content";

export type SiteSettings = {
  heroAuto: boolean;          // ajouter les bannières automatiques (promos, rayons, livraison) après les vôtres
  tickerAccueil: string[];    // grande bande défilante grise de l'accueil ; vide = rayons + « C'est la qualité »
  tickerConfiance: string[];  // bande des engagements (bas de l'accueil, boutique)
  introActive: boolean;       // écran d'entrée BOBSPORT
  introBouton: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  heroAuto: true,
  tickerAccueil: [],
  tickerConfiance: TRUST,
  introActive: true,
  introBouton: "Entrer dans la boutique",
};

export const PLACEMENTS = {
  hero: { label: "Lookbook d'accueil", hint: "Le grand lookbook en haut de l'accueil." },
  annonce: { label: "Bandeau d'annonce", hint: "Une ligne tout en haut de chaque page : promo, nouvelle collection, ouverture d'une boutique…" },
  accueil: { label: "Encarts pub accueil", hint: "Bloc publicitaire au milieu de l'accueil, après les bons plans." },
  boutique: { label: "Encarts pub boutique", hint: "Bloc publicitaire en haut de la page Boutique." },
} as const;
export type Placement = keyof typeof PLACEMENTS;

export type PromoData = {
  id?: string;
  placement: Placement;
  kicker: string;
  title: string;
  text: string;
  ctaLabel: string;
  href: string;
  image: string;
  bg: string;
  dark: boolean;
  active: boolean;
  startsAt: string; // AAAA-MM-JJ ou vide
  endsAt: string;
};

export function readSettings(value: unknown): SiteSettings {
  const v = (value && typeof value === "object" ? value : {}) as Partial<SiteSettings>;
  const list = (x: unknown, d: string[]) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string" && !!s.trim()) : d);
  return {
    heroAuto: typeof v.heroAuto === "boolean" ? v.heroAuto : DEFAULT_SETTINGS.heroAuto,
    tickerAccueil: list(v.tickerAccueil, DEFAULT_SETTINGS.tickerAccueil),
    tickerConfiance: list(v.tickerConfiance, DEFAULT_SETTINGS.tickerConfiance),
    introActive: typeof v.introActive === "boolean" ? v.introActive : DEFAULT_SETTINGS.introActive,
    introBouton: typeof v.introBouton === "string" && v.introBouton.trim() ? v.introBouton : DEFAULT_SETTINGS.introBouton,
  };
}
