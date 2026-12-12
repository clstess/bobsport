/**
 * Lookbook de l'accueil : données partagées (serveur, admin, page).
 * Les looks se règlent dans Admin → Pubs & bannières → Lookbook d'accueil ;
 * tant que rien n'est enregistré, les looks par défaut ci-dessous s'affichent.
 */

export type LookSpotData = { x: number; y: number; label: string; href: string };
export type LookData = {
  src: string;            // photo (Cloudinary, adresse https ou fichier de public/)
  w: number; h: number;   // taille d'origine de la photo, en pixels
  title: string;          // titre en grand
  caption: string;        // phrase sous le titre
  alt: string;            // description de la photo pour les lecteurs d'écran
  href: string;           // lien du bouton « Voir le look »
  focus: [number, number]; // point gardé au recadrage, de 0 à 1 (gauche→droite, haut→bas)
  spots: LookSpotData[];  // pièces cliquables, positions de 0 à 1 sur la photo d'origine
};

export const MAX_LOOKS = 8;
export const MAX_SPOTS = 8;

const clamp01 = (n: unknown) => Math.min(1, Math.max(0, Number(n) || 0));
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const okHref = (v: string) => (v.startsWith("/") || /^https?:\/\//.test(v) ? v : "/boutique");
const okSrc = (v: string) => v.startsWith("/") || /^https:\/\//.test(v);

/** Lecture sûre de ce qui est enregistré (on ignore tout look incomplet). */
export function readLooks(value: unknown): LookData[] | null {
  if (!Array.isArray(value)) return null;
  const looks = value.slice(0, MAX_LOOKS).flatMap((v): LookData[] => {
    if (!v || typeof v !== "object") return [];
    const o = v as Record<string, unknown>;
    const src = str(o.src, 500), title = str(o.title, 40);
    const w = Math.round(Number(o.w)), h = Math.round(Number(o.h));
    if (!okSrc(src) || !title || !(w > 0) || !(h > 0)) return [];
    const f = Array.isArray(o.focus) ? o.focus : [0.5, 0.35];
    const spots = (Array.isArray(o.spots) ? o.spots : []).slice(0, MAX_SPOTS).flatMap((sp): LookSpotData[] => {
      if (!sp || typeof sp !== "object") return [];
      const p = sp as Record<string, unknown>;
      const label = str(p.label, 40);
      return label ? [{ x: clamp01(p.x), y: clamp01(p.y), label, href: okHref(str(p.href, 300)) }] : [];
    });
    return [{
      src, w, h, title, caption: str(o.caption, 200), alt: str(o.alt, 200) || title,
      href: okHref(str(o.href, 300) || "/boutique"), focus: [clamp01(f[0]), clamp01(f[1])], spots,
    }];
  });
  return looks;
}

export const DEFAULT_LOOKS: LookData[] = [
  {
    src: "/lookbook/look-1.jpg", w: 998, h: 1280, focus: [0.42, 0.38],
    title: "Camo & carreaux",
    alt: "Deux clients BOBSPORT devant le miroir de la boutique, chemise camouflage et chemise à carreaux",
    caption: "Chemise camouflage zippée, chemise à carreaux, jeans larges délavés et sneakers.",
    href: "/boutique/vetements",
    spots: [
      { x: 0.2, y: 0.42, label: "Chemise camouflage", href: "/boutique?q=chemise#produits" },
      { x: 0.43, y: 0.4, label: "Chemise à carreaux", href: "/boutique?q=chemise#produits" },
      { x: 0.5, y: 0.74, label: "Jean large", href: "/boutique?q=jean#produits" },
      { x: 0.17, y: 0.89, label: "Sneakers noires", href: "/boutique/chaussures" },
    ],
  },
  {
    src: "/lookbook/look-2.jpg", w: 986, h: 1280, focus: [0.45, 0.4],
    title: "Short moucheté",
    alt: "Client BOBSPORT en chemise camouflage, short en jean moucheté et sneakers noires",
    caption: "Chemise camouflage, short en jean moucheté, lunettes blanches et sneakers noires.",
    href: "/boutique/vetements",
    spots: [
      { x: 0.42, y: 0.29, label: "Lunettes", href: "/boutique?q=lunettes#produits" },
      { x: 0.5, y: 0.47, label: "Chemise camouflage", href: "/boutique?q=chemise#produits" },
      { x: 0.46, y: 0.69, label: "Short en jean", href: "/boutique?q=short#produits" },
      { x: 0.4, y: 0.89, label: "Sneakers noires", href: "/boutique/chaussures" },
    ],
  },
  {
    src: "/lookbook/look-3.jpg", w: 1058, h: 1280, focus: [0.6, 0.32],
    title: "Racing rouge",
    alt: "Clients BOBSPORT, veste racing rouge et blouson en cuir noir",
    caption: "Veste racing rouge, pantalon noir à boucles, casquette et sneakers rouges.",
    href: "/boutique/vetements",
    spots: [
      { x: 0.69, y: 0.11, label: "Casquette", href: "/boutique?q=casquette#produits" },
      { x: 0.66, y: 0.37, label: "Veste racing", href: "/boutique?q=veste#produits" },
      { x: 0.66, y: 0.63, label: "Pantalon noir", href: "/boutique?q=pantalon#produits" },
      { x: 0.25, y: 0.66, label: "Blouson en cuir", href: "/boutique?q=blouson#produits" },
      { x: 0.6, y: 0.93, label: "Sneakers rouges", href: "/boutique/chaussures" },
    ],
  },
];
