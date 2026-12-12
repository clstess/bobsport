import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/breadcrumb";
import { ProductListing } from "@/components/product-listing";
import { Faq } from "@/components/faq";
import { SectionNav } from "@/components/section-nav";
import { Ticker } from "@/components/ticker";
import { getPromos, getSettings } from "@/lib/promos";
import { PromoBand } from "@/components/promo-band";
import { CATEGORY_HINT } from "@/lib/content";
import { formatPrice } from "@/lib/format";
import type { CatalogParams } from "@/lib/catalog";

export const metadata: Metadata = { title: "Boutique", description: "Vêtements, chaussures, bijoux et sacs BOBSPORT. Livraison sous 48 h à Abidjan, paiement Mobile Money." };

export default async function ShopPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const sp = await searchParams;
  // Ancien format /boutique?categorie=… : on garde la compatibilité.
  const [categories, stores] = await Promise.all([
    prisma.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: { where: { active: true } } } } } }),
    prisma.store.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { name: "asc" }] }),
  ]);
  const ads = await getPromos("boutique");
  const total = categories.reduce((n, c) => n + c._count.products, 0);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-8"><Breadcrumb items={[{ label: "Boutique" }]} /></div>

      <section className="mx-auto max-w-7xl px-4 pt-8">
        <p className="font-semibold text-muted">Le comptoir</p>
        <h1 className="display text-6xl sm:text-8xl md:text-[10rem] mt-2">La boutique</h1>
        <p className="mt-4 text-lg max-w-lg">Choisissez un produit et voyez exactement ce que vous recevez : matière, taille et stock réel.</p>
      </section>

      {ads.length > 0 && (
        <section className={`mx-auto max-w-7xl px-4 mt-10 grid gap-4 ${ads.length > 1 ? "lg:grid-cols-2" : ""}`} aria-label="Offres du moment">
          {ads.map((p) => <PromoBand key={p.id} promo={p} />)}
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 mt-14" aria-labelledby="familles">
        <h2 id="familles" className="font-bold text-xl">Choisir un rayon</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={`/boutique/${c.slug}`} className="inline-flex items-center gap-2 rounded-full bg-card border border-line px-4 py-2 font-semibold hover:border-ink">
                {c.name} <span className="text-muted font-normal">{c._count.products}</span>
              </Link>
            </li>
          ))}
          <li className="self-center text-muted px-2">{total} produits au total</li>
        </ul>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/boutique/${c.slug}`} className="group flex flex-col rounded-3xl bg-card border border-line p-6 hover:border-ink">
              <span className="text-sm text-muted">{c._count.products} produit{c._count.products > 1 ? "s" : ""}</span>
              <span className="display text-5xl mt-2">{c.name}</span>
              <span className="mt-3 text-muted flex-1">{CATEGORY_HINT[c.slug] ?? c.description}</span>
              <span className="mt-6 font-semibold group-hover:underline underline-offset-4">Voir les {c.name.toLowerCase()} →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-20">
        <h2 className="display text-5xl sm:text-6xl md:text-7xl mb-8">Tous les produits</h2>
        <ProductListing sp={sp} basePath="/boutique" />
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-28">
        <div className="rounded-3xl bg-cobalt text-white p-8 md:p-12 grid gap-6 md:grid-cols-2 items-end">
          <h2 className="display text-5xl md:text-7xl">Ce que vous voyez, c&apos;est ce que vous recevez.</h2>
          <p className="text-lg text-white/85">Les photos sont celles des articles en boutique, sans retouche de couleur. Le stock affiché est le stock réel, mis à jour à chaque commande payée.</p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 mt-28">
        <h2 className="display text-5xl sm:text-6xl md:text-7xl mb-8">Questions</h2>
        <Faq items={[
          ["Comment se passe une commande ?", "Vous choisissez vos articles, indiquez livraison ou retrait, puis payez par Mobile Money. Vous recevez un numéro de commande ; à Abidjan, la livraison arrive sous 48 h."],
          ["Faut-il créer un compte ?", "Non, vos coordonnées suffisent. Un compte permet de retrouver vos commandes, vos favoris et vos informations de livraison sur tous vos appareils."],
          ["Puis-je payer par carte ?", "Pas encore. Le paiement se fait aujourd'hui par Orange Money, MTN MoMo, Moov Money ou Wave. La carte bancaire arrive bientôt."],
          ["Livrez-vous hors d'Abidjan ?", "Oui, dans tout le pays en 2 à 5 jours ouvrés. Les frais dépendent de la ville et sont affichés avant le paiement."],
        ]} />
        <Link href="/collection" className="inline-block mt-8 font-semibold underline underline-offset-4">Voir comment on choisit nos produits →</Link>
      </section>

      <SectionNav prev={{ href: "/collection", title: "Collection", hint: "Comment on choisit" }} next={{ href: "/favoris", title: "Favoris", hint: "Les pièces que vous gardez" }} />
      <div className="mt-24"><Ticker items={(await getSettings()).tickerConfiance} /></div>
    </>
  );
}
