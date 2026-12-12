import type { MetadataRoute } from "next";

const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/compte", "/commande", "/commandes", "/panier", "/favoris", "/connexion", "/inscription"] }],
    sitemap: `${site()}/sitemap.xml`,
    host: site(),
  };
}
