"use client";
// La bibliothèque border-beam utilise des hooks React sans directive « use client » :
// ce fichier la marque comme composant client pour pouvoir l'utiliser dans l'App Router de Next.js.
import { BorderBeam } from "border-beam";
import type {
  BorderBeamProps,
  BorderBeamSize,
  BorderBeamTheme,
  BorderBeamColorVariant,
} from "border-beam";

export type {
  BorderBeamProps,
  BorderBeamSize,
  BorderBeamTheme,
  BorderBeamColorVariant,
};

export { BorderBeam };
export default BorderBeam;
