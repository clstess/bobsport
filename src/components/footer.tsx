import Link from "next/link";
import { LogoImage } from "./logo";
import { CookieSettingsButton } from "./cookie-banner";
import { InstallAppButton } from "./pwa";
import { prisma } from "@/lib/prisma";

export async function Footer() {
  const stores = await prisma.store.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { name: "asc" }] });
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <LogoImage size={150} className="ring-1 ring-white/20" />
          <p className="mt-4 text-white/70 max-w-sm">Sport et style à Abidjan : vêtements, chaussures, bijoux et sacs, choisis pour durer. C&apos;est la qualité.</p>
          <Link href="/boutique" className="btn mt-6 bg-white text-ink hover:bg-white/85">Voir la boutique</Link>
        </div>
        <nav aria-label="Pied de page">
          <h2 className="font-bold mb-4">Navigation</h2>
          <ul className="space-y-2 text-white/80">
            {[["/collection", "Collection"], ["/boutique", "Boutique"], ["/compte", "Compte"], ["/favoris", "Mes favoris"], ["/panier", "Panier"], ["/commandes", "Mes commandes"], ["/magasins", "Nos boutiques"], ["/conditions", "Livraison et retours"]].map(([h, l]) => (
              <li key={h}><Link href={h} className="hover:underline">{l}</Link></li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="font-bold mb-4">Livraison</h2>
          <p className="text-white/80">À domicile à Abidjan sous 24 à 48 h. Intérieur du pays en 2 à 5 jours.</p>
          <p className="mt-3 text-white/80">Retrait gratuit à {stores.map((s) => s.area.split(",")[0]).join(", ").replace(/, ([^,]*)$/, " ou $1")}.</p>
        </div>
        <div>
          <h2 className="font-bold mb-4">Paiement</h2>
          <ul className="space-y-1 text-white/80">
            <li>Orange Money</li><li>MTN MoMo</li><li>Moov Money</li><li>Wave</li>
          </ul>
          <p className="mt-3 text-sm text-white/60">Paiement sécurisé par CinetPay.</p>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="mx-auto max-w-7xl px-4 py-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-white/60">
          <p>© {new Date().getFullYear()} BOBSPORT — bobsport.ci</p>
          <nav aria-label="Informations légales" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/mentions-legales" className="hover:text-white hover:underline">Mentions légales</Link>
            <Link href="/confidentialite" className="hover:text-white hover:underline">Confidentialité</Link>
            <Link href="/conditions" className="hover:text-white hover:underline">Conditions de vente</Link>
            <CookieSettingsButton className="hover:text-white hover:underline" />
            <InstallAppButton className="font-semibold text-sun hover:underline" />
          </nav>
          <a href="#haut" className="font-semibold text-white hover:underline">Remonter ↑</a>
        </div>
      </div>
    </footer>
  );
}
