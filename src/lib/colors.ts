/** Teinte d'affichage pour les noms de couleurs utilisés dans la boutique. */
const COLORS: Record<string, string> = {
  noir: "#161616", blanc: "#f2f2f0", orange: "#f6a200", bleu: "#1f3bff", "bleu nuit": "#141e3c",
  vert: "#2e6b4f", gris: "#7a7a7a", "gris clair": "#d9d9d9", "gris anthracite": "#3a3a3a",
  rose: "#c2185b", jaune: "#ffc400", marron: "#8b6b4a", "rouge brique": "#a33b2b", rouge: "#d0021b",
  doré: "#d4af37", dore: "#d4af37", argent: "#c0c4c8", beige: "#d9c7a7", violet: "#6b3fa0",
};

export function swatchFor(name: string) {
  const key = name.trim().toLowerCase();
  if (COLORS[key]) return COLORS[key];
  const first = Object.keys(COLORS).find((k) => key.startsWith(k));
  if (first) return COLORS[first];
  // Couleur inconnue : une teinte stable tirée du nom
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 45% 45%)`;
}

/** Teinte du fond de la fiche : la couleur elle-même, sauf noir/blanc/gris qui prennent le bleu BOBSPORT. */
export function tintFor(name: string) {
  const hex = swatchFor(name);
  const m = hex.match(/^#(..)(..)(..)$/);
  if (!m) return hex;
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16));
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  return sat < 40 ? "#5b7cff" : hex;
}

/** Nom de couleur le plus proche d'une teinte (#rrggbb), pour nommer une couleur proposée. */
export function nearestColorName(hex: string) {
  const rgb = (h: string) => { const m = h.match(/^#?(..)(..)(..)$/); return m ? m.slice(1).map((x) => parseInt(x, 16)) : [0, 0, 0]; };
  const [r, g, b] = rgb(hex);
  let best = "noir", d = Infinity;
  for (const [name, h] of Object.entries(COLORS)) {
    if (name === "dore") continue;
    const [r2, g2, b2] = rgb(h);
    // Distance pondérée selon la sensibilité de l'œil
    const dist = 2 * (r - r2) ** 2 + 4 * (g - g2) ** 2 + 3 * (b - b2) ** 2;
    if (dist < d) { d = dist; best = name; }
  }
  return best.charAt(0).toUpperCase() + best.slice(1);
}

/** Lecture sûre de la carte « couleur → teinte » enregistrée sur un produit. */
export function readColorHexes(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) && k.trim()) out[k.trim()] = v.toLowerCase();
  }
  return out;
}
