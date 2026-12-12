"use client";
/**
 * Envoi d'une photo depuis l'ordinateur ou le téléphone de l'admin.
 * La photo est d'abord allégée dans le navigateur (2400 px au plus, WebP) : l'envoi est rapide,
 * et elle passe sous les limites d'envoi de l'hébergeur. Les SVG et GIF sont envoyés tels quels.
 */

const MAX_SIDE = 2400;

async function compress(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    // Déjà petite et légère : on ne touche à rien
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) { bmp.close(); return file; }
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file; // format que le navigateur ne sait pas lire : envoyé tel quel
  }
}

export async function uploadImage(file: File, opts: { keepBackground?: boolean } = {}): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Ce fichier n'est pas une image.");
  const light = await compress(file);
  const body = new FormData();
  body.append("file", light);
  if (opts.keepBackground) body.append("keepBackground", "1");
  const res = await fetch("/api/upload", { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
  return json.url as string;
}
