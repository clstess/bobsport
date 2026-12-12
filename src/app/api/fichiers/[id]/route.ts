import { prisma } from "@/lib/prisma";

/** Sert une photo enregistrée en base (envoyée depuis l'admin sans Cloudinary). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = await prisma.upload.findUnique({ where: { id } });
  if (!file) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(file.size),
      // L'adresse ne change jamais pour un fichier donné : mise en cache longue
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
