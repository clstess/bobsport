import { NextResponse } from "next/server";
import { isStaffRole, sessionRole } from "@/lib/auth";
import { cloudinaryEnabled, uploadToCloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

// L'envoi prépare aussi les versions HD : on laisse jusqu'à 60 s.
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isStaffRole(await sessionRole())) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const form = await req.formData();
  // Visuels de pub / bannière : on garde le fond (pas de détourage)
  const keepBackground = form.get("keepBackground") === "1";
  // Adresse d'une image en ligne : importée dans Cloudinary (fond retiré, HD)
  const url = form.get("url");
  if (typeof url === "string" && !cloudinaryEnabled()) {
    return NextResponse.json({ code: "NO_CLOUDINARY", error: "Cloudinary n'est pas configuré : l'adresse est gardée telle quelle." }, { status: 400 });
  }
  if (typeof url === "string") {
    if (url.startsWith("/") || /\.svg($|\?)/i.test(url)) return NextResponse.json({ url }); // visuel du site : déjà sans fond
    if (!/^https?:\/\//.test(url)) return NextResponse.json({ error: "Adresse d'image invalide." }, { status: 400 });
    try {
      return NextResponse.json({ url: await uploadToCloudinary(url, { keepBackground }) });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Import impossible" }, { status: 500 });
    }
  }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Aucun fichier" }, { status: 400 });
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "Image JPG, PNG ou WebP de 10 Mo maximum." }, { status: 400 });
  }
  // Sans Cloudinary : la photo est enregistrée dans la base de données du site.
  if (!cloudinaryEnabled()) {
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "Photo trop lourde (4 Mo au plus). Réduisez-la puis réessayez." }, { status: 400 });
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (!allowed.includes(file.type)) return NextResponse.json({ error: "Format accepté : JPG, PNG, WebP, GIF ou AVIF." }, { status: 400 });
    const saved = await prisma.upload.create({ data: { mime: file.type, size: file.size, data: Buffer.from(await file.arrayBuffer()) } });
    return NextResponse.json({ url: `/api/fichiers/${saved.id}` });
  }
  try {
    return NextResponse.json({ url: await uploadToCloudinary(file, { keepBackground }) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Échec de l'upload" }, { status: 500 });
  }
}
