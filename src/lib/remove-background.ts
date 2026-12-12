"use client";
/**
 * Retire le fond d'une photo de studio (blanc, gris, couleur unie, même avec dégradé ou ombre douce)
 * directement dans le navigateur. Principe : on part des bords et on efface de proche en proche tant que
 * la couleur varie doucement ; l'article commence là où la couleur change franchement (son contour).
 * Ensuite l'image est recadrée au plus près de l'article, pour qu'il remplisse la place disponible.
 * Les SVG sont rendus tels quels ; les images déjà transparentes sont seulement recadrées.
 * Limite : un fond chargé (décor, boutique, extérieur) ne peut pas être retiré ainsi.
 */

import { hdImage, isCloudinary } from "./image-quality";

const cache = new Map<string, Promise<string>>();

/**
 * maxSize : taille de travail. 2400 px pour la page produit (net sur écran 4K / Retina),
 * 1200 px pour les vignettes. Les photos Cloudinary arrivent déjà nettoyées (voir image-quality.ts),
 * les autres reçoivent un léger renforcement de netteté ici.
 */
export function removeBackground(src: string, tolerance = 38, maxSize = 2400): Promise<string> {
  if (!src || /\.svg($|\?)/i.test(src) || src.startsWith("data:image/svg")) return Promise.resolve(src);
  const key = `${maxSize}|${src}`;
  if (!cache.has(key)) cache.set(key, run(src, tolerance, maxSize).catch(() => src));
  return cache.get(key)!;
}

function load(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // Cloudinary et les images du site l'autorisent
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function run(src: string, tol: number, maxSize: number): Promise<string> {
  const cloud = isCloudinary(src);
  const img = await load(cloud ? hdImage(src, maxSize) : src);
  // On travaille au plus à maxSize px : assez net, rapide.
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return src;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;

  // Déjà détourée ? (coins transparents) : on recadre seulement.
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  if (corners.every((i) => px[i * 4 + 3] < 20)) return cropToContent(canvas, ctx, data, src);

  // Couleur du fond : médiane des pixels du bord (insensible à un objet qui touche le bord)
  const rs: number[] = [], gs: number[] = [], bs: number[] = [];
  const sample = (x: number, y: number) => { const i = (y * w + x) * 4; rs.push(px[i]); gs.push(px[i + 1]); bs.push(px[i + 2]); };
  for (let x = 0; x < w; x += 3) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y += 3) { sample(0, y); sample(w - 1, y); }
  const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
  const r = med(rs), g = med(gs), b = med(bs);

  // Bord trop varié (décor, boutique, extérieur) : on laisse la photo telle quelle.
  let busy = 0;
  for (let k = 0; k < rs.length; k++) if (Math.abs(rs[k] - gs[k] - (r - g)) + Math.abs(gs[k] - bs[k] - (g - b)) > 8 + tol * 0.5 || Math.abs((rs[k] + gs[k] + bs[k]) / 3 - (r + g + b) / 3) > tol * 2.6) busy++;
  if (busy / rs.length > 0.35) return src;

  /*
   * Diffusion depuis les bords. Un pixel rejoint le fond si :
   *  - sa teinte reste celle du fond (la luminosité peut varier : dégradé, vignettage, ombre douce du studio) ;
   *  - sa luminosité reste dans une marge large ;
   *  - il n'est pas sur un contour (carte des contours calculée sur 2 pixels de part et d'autre).
   * L'article s'arrête donc à son contour, même s'il est proche du fond (crème sur gris clair).
   */
  const n = w * h;
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    L[p] = (px[i] + px[i + 1] + px[i + 2]) / 3;
    A[p] = px[i] - px[i + 1];      // rouge ↔ vert
    B[p] = px[i + 1] - px[i + 2];  // vert ↔ bleu
  }
  const Lb = (r + g + b) / 3, Ab = r - g, Bb = g - b;
  const diff = (p: number, q: number) => Math.max(Math.abs(L[p] - L[q]), (Math.abs(A[p] - A[q]) + Math.abs(B[p] - B[q])) * 1.2);
  const edge = new Float32Array(n);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const p = y * w + x;
    edge[p] = Math.max(diff(p - 2, p + 2), diff(p - 2 * w, p + 2 * w), diff(p - 2 * w - 2, p + 2 * w + 2), diff(p - 2 * w + 2, p + 2 * w - 2));
  }
  const edgeTol = tol * 0.55;           // au-delà : contour de l'article
  const tintTol = 6 + tol * 0.17;       // écart de teinte toléré avec le fond (≈ 12)
  const lumTol = tol * 2.6;             // écart de luminosité toléré (ombres comprises)
  const isBg = (q: number) => edge[q] <= edgeTol
    && Math.abs(A[q] - Ab) + Math.abs(B[q] - Bb) <= tintTol
    && Math.abs(L[q] - Lb) <= lumTol;
  const bg = new Uint8Array(n);
  const stack: number[] = [];
  const seed = (p: number) => { if (!bg[p] && Math.abs(A[p] - Ab) + Math.abs(B[p] - Bb) <= tintTol && Math.abs(L[p] - Lb) <= lumTol) { bg[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w, y = (p / w) | 0;
    if (x > 0 && !bg[p - 1] && isBg(p - 1)) { bg[p - 1] = 1; stack.push(p - 1); }
    if (x < w - 1 && !bg[p + 1] && isBg(p + 1)) { bg[p + 1] = 1; stack.push(p + 1); }
    if (y > 0 && !bg[p - w] && isBg(p - w)) { bg[p - w] = 1; stack.push(p - w); }
    if (y < h - 1 && !bg[p + w] && isBg(p + w)) { bg[p + w] = 1; stack.push(p + w); }
  }
  // La bande de contour (2 px) qui sépare le fond de l'article : effacée si sa couleur est celle du fond.
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (bg[p]) continue;
      if ((bg[p - 1] || bg[p + 1] || bg[p - w] || bg[p + w]) && Math.abs(A[p] - Ab) + Math.abs(B[p] - Bb) <= tintTol * 0.6 && Math.abs(L[p] - Lb) <= tol * 0.6) bg[p] = 2;
    }
  }

  // Petits îlots de fond pris dans l'article (reflets) : on les garde, seule la zone reliée aux bords part.
  // Contour adouci : alpha = part de fond dans le voisinage 3 × 3 (anti-crénelage, pas de liseré).
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (bg[p]) { px[p * 4 + 3] = 0; continue; }
      let n = 0, t = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        t++; if (bg[yy * w + xx]) n++;
      }
      if (n) px[p * 4 + 3] = Math.round(255 * (1 - (n / t) * 0.75));
    }
  }
  if (!cloud) sharpen(data, w, h);

  ctx.putImageData(data, 0, 0);
  return cropToContent(canvas, ctx, data, src);
}

/** Recadre l'image sur la zone non transparente, avec une petite marge, et la renvoie en PNG. */
async function cropToContent(canvas: HTMLCanvasElement, _ctx: CanvasRenderingContext2D, data: ImageData, fallback: string) {
  const { width: w, height: h } = canvas;
  const px = data.data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  let out: HTMLCanvasElement = canvas;
  if (x1 > x0 && y1 > y0) {
    const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    // On ne recadre que s'il y a vraiment de la place perdue (plus de 8 % d'un côté)
    if (cw < w * 0.92 || ch < h * 0.92) {
      out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      out.getContext("2d")!.drawImage(canvas, x0, y0, cw, ch, 0, 0, cw, ch);
    }
  }
  const blob: Blob | null = await new Promise((res) => out.toBlob(res, "image/png"));
  return blob ? URL.createObjectURL(blob) : fallback;
}

/** Netteté douce (masque flou 3×3) pour les photos qui ne passent pas par Cloudinary. */
function sharpen(data: ImageData, w: number, h: number, amount = 0.35) {
  const src = new Uint8ClampedArray(data.data);
  const px = data.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const blur = (src[i - 4 + c] + src[i + 4 + c] + src[i - w * 4 + c] + src[i + w * 4 + c] + src[i + c] * 4) / 8;
        px[i + c] = src[i + c] + (src[i + c] - blur) * amount * 2;
      }
    }
  }
}
