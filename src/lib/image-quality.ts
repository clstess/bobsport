/**
 * Système d'images HD de BOBSPORT (Cloudinary).
 *
 * Chaque photo est servie avec cette chaîne de transformations :
 *   e_background_removal  fond retiré par IA (photo marquée à la préparation)
 *   e_upscale             agrandissement par IA (petites photos seulement, marqué à la préparation)
 *   e_improve             couleurs, contraste et lumière corrigés
 *   e_sharpen:60          netteté
 *   c_limit,w_…           largeur demandée, sans dépasser la photo
 *   q_auto:best           compression la plus fidèle
 *   f_webp                format léger qui garde la transparence
 *
 * Les marqueurs (e_background_removal, e_upscale) sont inscrits dans l'URL enregistrée en base :
 * ils indiquent que ces versions ont bien été préparées chez Cloudinary.
 * Seules 4 largeurs sont utilisées dans tout le site, préparées à l'avance (quota maîtrisé).
 * Les images hors Cloudinary (visuels SVG du site) sont rendues telles quelles.
 */

export const HD_WIDTHS = [480, 1200, 2400, 3840] as const;

const BG = "e_background_removal";
const UPSCALE = "e_upscale";

export type HdFlags = { bg: boolean; upscale: boolean };

export const isCloudinary = (src: string) => /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(src);

/** Plus petite largeur standard ≥ la largeur demandée. */
export const snapWidth = (w: number) => HD_WIDTHS.find((x) => x >= w) ?? HD_WIDTHS[HD_WIDTHS.length - 1];

/** Chaîne de transformations HD pour une largeur donnée. Le détourage doit venir en premier. */
export function hdChain(width: number, f: Partial<HdFlags> = {}) {
  return [f.bg ? BG : null, f.upscale ? UPSCALE : null, "e_improve", "e_sharpen:60", `c_limit,w_${width}`, "q_auto:best", "f_webp"]
    .filter(Boolean)
    .join("/");
}

/** Découpe une URL Cloudinary : base, transformations déjà présentes, version + identifiant. */
function parse(src: string) {
  const m = src.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload)\/(.*)$/);
  if (!m) return null;
  const parts = m[2].split("/");
  let idx = parts.findIndex((p) => /^v\d+$/.test(p) || !/^[a-z]{1,3}_/.test(p));
  if (idx < 0) idx = parts.length - 1;
  return { base: m[1], transforms: parts.slice(0, idx), rest: parts.slice(idx).join("/") };
}

export function flagsOf(src: string): HdFlags {
  const t = parse(src)?.transforms ?? [];
  return { bg: t.includes(BG), upscale: t.includes(UPSCALE) };
}

/** Identifiant Cloudinary (public_id) d'une URL : sans version ni extension. */
export function publicIdOf(src: string) {
  const p = parse(src);
  if (!p) return null;
  return p.rest.replace(/^v\d+\//, "").replace(/\.[a-z0-9]+$/i, "");
}

/** URL à enregistrer : l'originale + les marqueurs des versions préparées. */
export function withFlags(src: string, f: HdFlags) {
  const p = parse(src);
  if (!p) return src;
  const marks = [f.bg ? BG : null, f.upscale ? UPSCALE : null].filter(Boolean) as string[];
  return `${p.base}/${marks.length ? marks.join("/") + "/" : ""}${p.rest}`;
}

/** URL nettoyée et à la bonne largeur. Pour une image hors Cloudinary, renvoie l'image d'origine. */
export function hdImage(src: string, width = 1200) {
  if (!src || !isCloudinary(src)) return src;
  const p = parse(src);
  if (!p) return src;
  return `${p.base}/${hdChain(snapWidth(width), flagsOf(src))}/${p.rest}`;
}
