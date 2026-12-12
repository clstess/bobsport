import crypto from "node:crypto";
import { HD_WIDTHS, type HdFlags, flagsOf, hdChain, isCloudinary, publicIdOf, withFlags } from "./image-quality";

export const cloudinaryEnabled = () =>
  !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** Au-dessous de cette taille, la photo est agrandie par IA (limite Cloudinary : moins de 4,2 mégapixels). */
const UPSCALE_MAX_PIXELS = 4_000_000;

const env = () => ({
  cloud: process.env.CLOUDINARY_CLOUD_NAME!,
  key: process.env.CLOUDINARY_API_KEY!,
  secret: process.env.CLOUDINARY_API_SECRET!,
});

const now = () => Math.floor(Date.now() / 1000).toString();

/** Appel signé à l'API Cloudinary (upload ou explicit). */
async function call(endpoint: "upload" | "explicit", params: Record<string, string>, file?: File | string) {
  const { cloud, key, secret } = env();
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const body = new FormData();
  if (file) body.append("file", file);
  body.append("api_key", key);
  for (const [k, v] of Object.entries(params)) body.append(k, v);
  body.append("signature", crypto.createHash("sha1").update(toSign + secret).digest("hex"));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/${endpoint}`, { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, json };
}

/**
 * Prépare chez Cloudinary les 4 versions HD d'une photo, en essayant d'abord le maximum
 * (fond retiré + agrandissement IA si la photo est petite), puis des options plus simples si un effet échoue.
 * Renvoie les effets obtenus.
 */
async function prepareHd(publicId: string, width: number, height: number, removeBg = true): Promise<HdFlags> {
  const small = width * height > 0 && width * height < UPSCALE_MAX_PIXELS;
  const tries: HdFlags[] = [
    ...(removeBg ? [{ bg: true, upscale: small }, ...(small ? [{ bg: true, upscale: false }] : [])] : []),
    ...(small ? [{ bg: false, upscale: true }] : []),
    { bg: false, upscale: false },
  ];
  for (const f of tries) {
    const eager = HD_WIDTHS.map((w) => hdChain(w, f)).join("|");
    const { ok, json } = await call("explicit", { public_id: publicId, type: "upload", timestamp: now(), eager });
    const good = ok && Array.isArray(json.eager) && json.eager.length === HD_WIDTHS.length && !json.eager.some((e: { error?: unknown }) => e?.error);
    if (good) return f;
    console.warn(`[Cloudinary] ${f.bg ? "détourage " : ""}${f.upscale ? "agrandissement " : ""}indisponible pour ${publicId} :`, json?.error?.message ?? "réponse incomplète");
  }
  return { bg: false, upscale: false };
}

/**
 * Envoie une photo (fichier, ou adresse d'une image en ligne) vers Cloudinary,
 * retire son fond par IA, l'agrandit si besoin et prépare ses versions HD.
 * Renvoie l'URL à enregistrer (avec les marqueurs des effets obtenus).
 */
export async function uploadToCloudinary(file: File | string, opts: { keepBackground?: boolean } = {}): Promise<string> {
  const folder = opts.keepBackground ? "bobsport/pubs" : "bobsport/produits";
  const { ok, json } = await call("upload", { folder, timestamp: now() }, file);
  if (!ok) throw new Error(json?.error?.message ?? "Échec de l'envoi vers Cloudinary");
  const flags = await prepareHd(json.public_id, json.width ?? 0, json.height ?? 0, !opts.keepBackground);
  return withFlags(json.secure_url as string, flags);
}

export type CleanResult = { url: string; status: "deja" | "nettoyee" | "ignoree" | "echec"; error?: string };

/**
 * Nettoie une photo déjà enregistrée :
 *  - photo Cloudinary sans détourage → fond retiré + versions HD ;
 *  - image en ligne ailleurs (JPG, PNG, WebP) → importée dans Cloudinary puis nettoyée ;
 *  - visuel SVG ou fichier du site → laissé tel quel (déjà sans fond).
 */
export async function cleanImage(src: string): Promise<CleanResult> {
  try {
    if (isCloudinary(src)) {
      if (flagsOf(src).bg) return { url: src, status: "deja" };
      const id = publicIdOf(src);
      if (!id) return { url: src, status: "ignoree" };
      const info = await call("explicit", { public_id: id, type: "upload", timestamp: now() });
      if (!info.ok) return { url: src, status: "echec", error: info.json?.error?.message };
      const f = await prepareHd(id, info.json.width ?? 0, info.json.height ?? 0);
      if (!f.bg) return { url: withFlags(src, f), status: "echec", error: "Détourage refusé par Cloudinary" };
      return { url: withFlags(src, f), status: "nettoyee" };
    }
    if (/^https?:\/\//.test(src) && !/\.svg($|\?)/i.test(src)) {
      const url = await uploadToCloudinary(src);
      return { url, status: flagsOf(url).bg ? "nettoyee" : "echec", error: flagsOf(url).bg ? undefined : "Importée, mais détourage refusé" };
    }
    return { url: src, status: "ignoree" };
  } catch (e) {
    return { url: src, status: "echec", error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

/* ───────────── Diagnostic (Admin → Lancement) ───────────── */

export type CheckStep = { label: string; ok: boolean; detail: string; image?: string };

const basicAuth = () => "Basic " + Buffer.from(`${env().key}:${env().secret}`).toString("base64");

/**
 * Vérifie le compte Cloudinary pas à pas. Avec full=true, envoie aussi une image de test
 * et essaie le détourage par IA (consomme un peu de crédit), puis supprime l'image de test.
 */
export async function diagnoseCloudinary(full = false): Promise<CheckStep[]> {
  const steps: CheckStep[] = [];
  const missing = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].filter((k) => !process.env[k]);
  steps.push({ label: "Clés dans .env", ok: !missing.length, detail: missing.length ? `Manquant : ${missing.join(", ")}` : `Cloud « ${env().cloud} »` });
  if (missing.length) return steps;

  const base = `https://api.cloudinary.com/v1_1/${env().cloud}`;
  try {
    const r = await fetch(`${base}/ping`, { headers: { Authorization: basicAuth() } });
    const j = await r.json().catch(() => ({}));
    steps.push({ label: "Connexion au compte", ok: r.ok, detail: r.ok ? "Clés acceptées" : j?.error?.message ?? `Refusé (${r.status}) : vérifiez le Cloud name, l'API key et l'API secret` });
    if (!r.ok) return steps;
  } catch (e) {
    steps.push({ label: "Connexion au compte", ok: false, detail: e instanceof Error ? e.message : "Cloudinary injoignable" });
    return steps;
  }

  try {
    const r = await fetch(`${base}/usage`, { headers: { Authorization: basicAuth() } });
    const j = await r.json();
    const c = j?.credits;
    steps.push({
      label: "Crédits du mois",
      ok: r.ok && (c?.used_percent ?? 0) < 90,
      detail: c ? `${Number(c.usage ?? 0).toFixed(2)} / ${c.limit ?? "?"} crédits utilisés (${Number(c.used_percent ?? 0).toFixed(1)} %) · offre ${j.plan ?? "?"}` : "Consommation indisponible",
    });
  } catch {
    steps.push({ label: "Crédits du mois", ok: true, detail: "Consommation indisponible (le reste fonctionne)" });
  }
  if (!full) return steps;

  // Image d'exemple publique de Cloudinary, toujours au même nom : un seul fichier de test reste sur le compte.
  let publicId: string | null = null;
  try {
    const { ok, json } = await call("upload", { public_id: "bobsport/diagnostic/test", overwrite: "true", invalidate: "true", timestamp: now() }, "https://res.cloudinary.com/demo/image/upload/sample.jpg");
    publicId = ok ? json.public_id : null;
    steps.push({ label: "Envoi d'une image", ok, detail: ok ? `Reçue (${json.width} × ${json.height} px)` : json?.error?.message ?? "Envoi refusé", image: ok ? json.secure_url : undefined });
    if (!ok || !publicId) return steps;

    const hd = HD_WIDTHS.slice(0, 1).map((w) => hdChain(w, { bg: true })).join("|");
    const ex = await call("explicit", { public_id: publicId, type: "upload", timestamp: now(), eager: hd });
    const e0 = ex.json?.eager?.[0];
    const bgOk = ex.ok && !!e0?.secure_url && !e0?.error;
    steps.push({
      label: "Détourage par IA",
      ok: bgOk,
      detail: bgOk ? "Fond retiré : l'aperçu doit montrer l'objet sur fond transparent" : ex.json?.error?.message ?? "Refusé : le détourage n'est peut-être pas disponible sur votre offre",
      image: bgOk ? e0.secure_url : undefined,
    });
  } catch (e) {
    steps.push({ label: "Envoi d'une image", ok: false, detail: e instanceof Error ? e.message : "Erreur" });
  }
  return steps;
}
