/**
 * Recherche intelligente : transforme une phrase en filtres, sans service externe.
 * « baskets blanches pour homme moins de 40 000 » → rayon Chaussures, Homme, prix ≤ 40 000, mot « blanc ».
 */
import { formatPrice, GENDER_LABEL } from "./format";

export type SmartQuery = {
  category?: string;
  gender?: "HOMME";
  promo?: boolean;
  size?: string;
  min?: number;
  max?: number;
  terms: string[];
  labels: string[];
};

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const CATEGORY_WORDS: [string, string, string[]][] = [
  ["vetements", "Vêtements", ["vetement", "habit", "maillot", "tshirt", "t-shirt", "tee", "short", "survetement", "veste", "jogging", "brassiere", "casquette", "polo", "sweat", "pull"]],
  ["chaussures", "Chaussures", ["chaussure", "basket", "sneaker", "crampon", "sandale", "running", "soulier", "tennis", "claquette"]],
  ["bijoux", "Bijoux", ["bijou", "chaine", "collier", "bague", "gourmette", "bracelet", "montre"]],
  ["sacs", "Sacs", ["sac", "banane", "duffel", "cartable"]],
];
const GENDER_WORDS: Record<string, SmartQuery["gender"]> = {
  homme: "HOMME", hommes: "HOMME", garcon: "HOMME", masculin: "HOMME",
};
// Mots qui désignent tout un rayon : ils ne deviennent pas des mots-clés en plus.
const GENERIC = new Set(["vetement", "habit", "chaussure", "basket", "sneaker", "soulier", "bijou", "sac"]);
const SIZES = new Set(["xs", "s", "m", "l", "xl", "xxl", "xxxl"]);
const PROMO_WORDS = ["promo", "promos", "promotion", "promotions", "solde", "soldes", "reduction", "pascher", "bonplan"];
const STOP = new Set(["femme", "femmes", "fille", "filles", "dame", "dames", "feminin", "enfant", "enfants", "bebe", "junior", "de", "des", "du", "le", "la", "les", "un", "une", "pour", "a", "au", "aux", "en", "et", "avec", "sans", "mon", "ma", "mes", "je", "veux", "cherche", "fcfa", "cfa", "f", "francs", "prix", "taille", "pas", "cher", "bon", "plan", "moins", "plus", "max", "maximum", "min", "minimum", "sous", "entre", "jusqu", "qu"]);

const amount = (s: string) => {
  const m = s.replace(/\s| |\./g, "").match(/^(\d+)(k|mille)?$/);
  if (!m) return undefined;
  return Number(m[1]) * (m[2] ? 1000 : 1);
};

export function parseSmartQuery(raw: string): SmartQuery {
  let q = norm(raw).replace(/(\d)[\s .](?=\d{3}\b)/g, "$1"); // 40 000 → 40000
  const out: SmartQuery = { terms: [], labels: [] };
  const shown: string[] = [];

  const between = q.match(/entre\s+(\d+k?)\s+(?:et|a|-)\s+(\d+k?)/);
  if (between) { out.min = amount(between[1]); out.max = amount(between[2]); q = q.replace(between[0], " "); }
  const under = q.match(/(?:moins de|max(?:imum)?|sous|jusqu'?a|<|-de)\s*(\d+k?)/);
  if (under) { out.max = amount(under[1]); q = q.replace(under[0], " "); }
  const over = q.match(/(?:plus de|min(?:imum)?|a partir de|>)\s*(\d+k?)/);
  if (over) { out.min = amount(over[1]); q = q.replace(over[0], " "); }

  const size = q.match(/(?:taille|pointure)\s+([a-z]{1,4}|\d{2})\b/);
  if (size && (SIZES.has(size[1]) || /^\d{2}$/.test(size[1]))) { out.size = size[1].toUpperCase(); q = q.replace(size[0], " "); }

  for (const w of q.split(/[^a-z0-9-]+/).filter(Boolean)) {
    const single = w.replace(/(x|s)$/, "");
    const cat = CATEGORY_WORDS.find(([, , words]) => words.some((k) => single === k || w === k));
    if (cat) {
      if (!out.category) { out.category = cat[0]; out.labels.push(cat[1]); }
      // « maillot », « crampons » : on garde le mot pour ne pas élargir à tout le rayon.
      if (!GENERIC.has(single)) { out.terms.push(single.length > 5 ? single.slice(0, 5) : single); shown.push(w); }
      continue;
    }
    if (GENDER_WORDS[w]) { out.gender = GENDER_WORDS[w]; continue; }
    if (PROMO_WORDS.includes(w)) { out.promo = true; continue; }
    if (STOP.has(w) || w.length < 2 || /^\d+k?$/.test(w)) continue;
    // Racine courte : « blanches » → « blanc », « rouges » → « rouge »
    out.terms.push(w.length > 5 ? w.slice(0, 5) : w);
    shown.push(w);
  }

  if (out.gender) out.labels.push(GENDER_LABEL[out.gender]);
  if (out.promo) out.labels.push("En promotion");
  if (out.min && out.max) out.labels.push(`${formatPrice(out.min)} à ${formatPrice(out.max)}`);
  else if (out.max) out.labels.push(`Jusqu'à ${formatPrice(out.max)}`);
  else if (out.min) out.labels.push(`Dès ${formatPrice(out.min)}`);
  if (out.size) out.labels.push(`Taille ${out.size}`);
  shown.forEach((t) => out.labels.push(`« ${t} »`));
  return out;
}
