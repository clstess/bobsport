"use client";
import { hdImage, isCloudinary } from "./image-quality";

/**
 * Chargeur d'images de next/image : les photos Cloudinary sont servies nettoyées, dans l'une des
 * 4 largeurs HD (jusqu'à 3840 px pour les écrans 4K). Les autres images sont rendues telles quelles.
 */
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (isCloudinary(src)) return hdImage(src, width);
  if (src.startsWith("blob:") || src.startsWith("data:")) return src;
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
