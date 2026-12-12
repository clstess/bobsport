import type React from "react";

/** Taille d'affichage d'un article, en % (100 = taille normale). Réglée dans Admin → Photos & tailles. */
export const SCALE_MIN = 50;
export const SCALE_MAX = 130;
export const SCALE_STEP = 5;
export const SCALE_DEFAULT = 100;

/**
 * Cadre de l'image dans une vignette, selon la taille réglée (s, en %).
 * Au-dessous de 100 % l'article rétrécit, posé au sol ; au-dessus il grandit en hauteur seulement,
 * sans jamais dépasser la largeur de sa carte (il ne déborde pas sur les voisins).
 */
export function scaledFrame(s: number): React.CSSProperties {
  const v = clampScale(s);
  return { position: "absolute", bottom: 0, left: "50%", translate: "-50% 0", width: `${Math.min(100, v)}%`, height: `${v}%` };
}

export const clampScale = (n: unknown) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(SCALE_MAX, Math.max(SCALE_MIN, v)) : SCALE_DEFAULT;
};
