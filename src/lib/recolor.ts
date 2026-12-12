"use client";
/**
 * Repeint la photo d'un article dans une autre couleur, directement dans le navigateur.
 *
 * 1. On repère la couleur principale de l'article (teinte dominante, ou blanc/gris/noir si l'article est neutre).
 * 2. Chaque pixel proche de cette couleur prend la nouvelle teinte, en gardant ses ombres et ses reflets.
 * 3. La précision règle ce qui compte comme « proche » : plus elle est haute, plus de zones changent
 *    (utile si des zones gardent l'ancienne couleur) ; plus elle est basse, plus la semelle, le logo
 *    ou les coutures restent intacts.
 * Fonctionne au mieux sur un article d'une seule couleur, fond retiré.
 */

const cache = new Map<string, Promise<string>>();

export function precisionLabel(p: number) {
  return p < 35 ? "stricte" : p <= 70 ? "équilibrée" : "large";
}

export function recolor(src: string, hex: string, precision = 60, maxSize = 1600): Promise<string> {
  if (!src || !/^#[0-9a-f]{6}$/i.test(hex)) return Promise.resolve(src);
  const key = `${src}|${hex}|${precision}|${maxSize}`;
  if (!cache.has(key)) cache.set(key, run(src, hex, precision, maxSize).catch(() => src));
  return cache.get(key)!;
}

function load(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

const hueDist = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (e0: number, e1: number, x: number) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const median = (a: number[]) => { if (!a.length) return 0.5; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

/** Couleur principale de l'article. */
function analyse(px: Uint8ClampedArray) {
  const hs: number[] = [], ss: number[] = [], ls: number[] = [], neutralL: number[] = [];
  const bins = new Float64Array(36);
  let opaque = 0;
  for (let i = 0; i < px.length; i += 16) { // 1 pixel sur 4
    if (px[i + 3] < 128) continue;
    opaque++;
    const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
    if (s > 0.2 && l > 0.1 && l < 0.92) { bins[Math.floor(h / 10) % 36] += s; hs.push(h); ss.push(s); ls.push(l); }
    else neutralL.push(l);
  }
  if (!opaque) return null;
  if (hs.length / opaque < 0.25) return { chromatic: false as const, h: 0, s: 0, l: median(neutralL) };
  let peak = 0;
  for (let b = 1; b < 36; b++) if (bins[b] > bins[peak]) peak = b;
  const centre = peak * 10 + 5;
  // Moyenne circulaire des teintes proches du pic
  let x = 0, y = 0;
  const mS: number[] = [], mL: number[] = [];
  hs.forEach((h, i) => {
    if (hueDist(h, centre) > 20) return;
    x += Math.cos((h * Math.PI) / 180); y += Math.sin((h * Math.PI) / 180);
    mS.push(ss[i]); mL.push(ls[i]);
  });
  const h = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return { chromatic: true as const, h, s: median(mS), l: median(mL) };
}

async function run(src: string, hex: string, precision: number, maxSize: number) {
  const img = await load(src);
  const nw = img.naturalWidth || 1000, nh = img.naturalHeight || 1000;
  const scale = Math.min(1, maxSize / Math.max(nw, nh));
  const w = Math.max(1, Math.round(nw * scale)), h = Math.max(1, Math.round(nh * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const source = analyse(px);
  if (!source) return src;

  const t = clamp01(precision / 100);
  const [tr, tg, tb] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [tH, tS, tL] = rgbToHsl(tr, tg, tb);
  const hueTol = 8 + 62 * t;          // 8° (stricte) à 70° (large)
  const minSat = 0.18 - 0.12 * t;
  const satTol = 0.12 + 0.2 * t;       // articles neutres
  const lumTol = 0.15 + 0.55 * t;

  // Correspondance de luminosité : la couleur d'origine devient la nouvelle, les ombres et reflets suivent.
  const mapL = (l: number) =>
    tL <= source.l ? l * (tL / Math.max(source.l, 0.01)) : 1 - (1 - l) * ((1 - tL) / Math.max(1 - source.l, 0.01));

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 8) continue;
    const [ph, ps, pl] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
    let w8: number;
    if (source.chromatic) {
      if (ps < minSat) continue;
      const d = hueDist(ph, source.h);
      w8 = 1 - smooth(hueTol * 0.7, hueTol, d);
      w8 *= smooth(minSat * 0.5, minSat + 0.04, ps); // gris et blancs épargnés
    } else {
      if (ps > satTol) continue;
      const d = Math.abs(pl - source.l);
      w8 = (1 - smooth(lumTol * 0.7, lumTol, d)) * (1 - smooth(satTol * 0.7, satTol, ps));
    }
    if (w8 <= 0) continue;
    const ns = clamp01(source.chromatic ? tS * (ps / Math.max(source.s, 0.05)) : tS);
    const [r, g, b] = hslToRgb(tH, ns, clamp01(mapL(pl)));
    px[i] = px[i] + (r - px[i]) * w8;
    px[i + 1] = px[i + 1] + (g - px[i + 1]) * w8;
    px[i + 2] = px[i + 2] + (b - px[i + 2]) * w8;
  }
  ctx.putImageData(data, 0, 0);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  return blob ? URL.createObjectURL(blob) : src;
}
