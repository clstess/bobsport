import type { MetadataRoute } from "next";

/** Fiche de l'application installable (PWA) : nom, icônes, couleurs, raccourcis. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BOBSPORT — C'est la qualité",
    short_name: "BOBSPORT",
    description: "Vêtements, chaussures, bijoux et sacs. Livraison à Abidjan, paiement Mobile Money.",
    lang: "fr",
    dir: "ltr",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f6f8",
    theme_color: "#000000",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Nouveautés", url: "/boutique?tri=nouveautes&source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mon panier", url: "/panier?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mes commandes", url: "/commandes?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
