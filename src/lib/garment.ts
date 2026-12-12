// Utilisable côté serveur (page d'accueil) et côté client (portant) : pas de "use client" ici.
import type { GarmentKind } from "@/components/ui/product-rail-gallery";

/** Forme du vêtement dessiné, devinée d'après le nom. null = pas un haut (short, casquette…) : il ne va pas sur le portant. */
export function garmentKind(name: string): GarmentKind | null {
  const n = name.toLowerCase();
  if (/manteau|parka|imperm[ée]able/.test(n)) return "coat";
  if (/capuche|hoodie/.test(n)) return "hoodie";
  if (/veste|coupe-vent|blouson|surv[êe]tement|jacket/.test(n)) return "jacket";
  if (/chemise/.test(n)) return "shirt";
  if (/pull|sweat|cardigan|maille/.test(n)) return "knit";
  if (/t-shirt|tshirt|tee|maillot|polo|brassi[èe]re|d[ée]bardeur|haut/.test(n)) return "tee";
  return null;
}
