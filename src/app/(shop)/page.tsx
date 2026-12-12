import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { LookbookHero } from "@/components/lookbook-hero";
import { getLookbook } from "@/lib/lookbook";
import { ProductRow } from "@/components/product-row";
import { Families } from "@/components/families";
import { ClothingRail, type RailProduct } from "@/components/clothing-rail";
import { garmentKind } from "@/lib/garment";
import { swatchFor } from "@/lib/colors";
import { Ticker } from "@/components/ticker";
import { CATEGORY_HINT } from "@/lib/content";
import { getSoldCounts, getTrendingIds } from "@/lib/sales";
import { formatPrice } from "@/lib/format";
import { getPromos, getSettings } from "@/lib/promos";
import { PromoBand } from "@/components/promo-band";

export const revalidate = 60;

const include = { category: true, variants: { select: { stock: true, color: true } } } as const;

export default async function HomePage() {
  const [all, categories, stores, session, trendingIds] = await Promise.all([
    prisma.product.findMany({ where: { active: true }, include, orderBy: { createdAt: "desc" } }),
    prisma.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: { where: { active: true } } } } } }),
    prisma.store.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { name: "asc" }] }),
    auth(),
    getTrendingIds(12),
  ]);
  // Réglés dans Admin → Pubs & bannières
  const [adPromos, settings, lookbook] = await Promise.all([getPromos("accueil"), getSettings(), getLookbook()]);
  const sold = await getSoldCounts(all.map((p) => p.id));
  const products = all.map((p) => ({ ...p, totalStock: p.variants.reduce((n, v) => n + v.stock, 0), sold: sold.get(p.id) ?? 0 }));
  const byId = new Map(products.map((p) => [p.id, p]));

  // Rangées
  const featured = products.filter((p) => p.featured);
  const latest = products.slice(0, 12);
  const deals = products.filter((p) => p.compareAtPrice && p.compareAtPrice > p.price);
  const small = [...products].filter((p) => p.price <= 10000).sort((a, b) => a.price - b.price);
  // Tendances : les plus vendus ; tant qu'il n'y a pas de ventes, la sélection mise en avant.
  const trending = trendingIds.length >= 4 ? trendingIds.map((id) => byId.get(id)!).filter(Boolean) : featured;
  const lastUnits = [...products].filter((p) => p.totalStock > 0 && p.totalStock <= 10).sort((a, b) => a.totalStock - b.totalStock);

  // Le portant : chaque haut, une fois par couleur en stock (10 cintres au plus)
  const rail: RailProduct[] = products
    .filter((p) => p.totalStock > 0 && garmentKind(p.name))
    .flatMap((p) => [...new Set<string>(p.variants.filter((v) => v.stock > 0).map((v) => String(v.color)))].map((color) => ({
      slug: p.slug, name: p.name, price: p.price, description: p.description, material: p.material, fit: p.fit, color, swatch: swatchFor(color),
      image: p.images.find((i) => !i.startsWith("/produits/")) ?? null, // dessins d'exemple ignorés
    })))
    .slice(0, 10);

  // Bannière
  const topDeal = [...deals].sort((a, b) => (b.compareAtPrice! - b.price) / b.compareAtPrice! - (a.compareAtPrice! - a.price) / a.compareAtPrice!)[0];
  const pick = (slug: string) => products.find((p) => p.category.slug === slug);
  const storeNames = stores.map((s) => s.area.split(",")[0]).join(", ").replace(/, ([^,]*)$/, " et $1");

  const budgets = [
    { label: "Moins de 10\u00a0000", sub: "FCFA", href: "/boutique?budget=moins-10000#produits" },
    { label: "10\u00a0000 à 25\u00a0000", sub: "FCFA", href: "/boutique?budget=10000-25000#produits" },
    { label: "Plus de 25\u00a0000", sub: "FCFA", href: "/boutique?budget=plus-25000#produits" },
    { label: "En promotion", sub: `${deals.length} produits`, href: "/boutique?promo=1#produits" },
  ];

  return (
    <>
      {/* Lookbook : réglé dans Admin → Pubs & bannières → Lookbook d'accueil */}
      <LookbookHero looks={lookbook.looks} />

      {/* Bandeau des rayons */}
      <div className="mt-10">
        <Ticker big light items={settings.tickerAccueil.length ? settings.tickerAccueil : [...categories.map((c) => c.name), "Abidjan", "C'est la qualité"]} />
      </div>

      <ProductRow title="Recommandé pour vous" hint="La sélection de l'équipe BOBSPORT" href="/collection" products={featured} />
      <ProductRow title="Tendances" hint={trendingIds.length >= 4 ? "Les plus commandés" : "Ce qui part en ce moment"} href="/boutique" products={trending} />

      {/* Bons plans par budget */}
      <section className="mx-auto max-w-7xl px-4 mt-16" aria-labelledby="budgets">
        <h2 id="budgets" className="text-2xl md:text-3xl font-bold mb-4" style={{ fontStretch: "110%" }}>Bons plans par budget</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {budgets.map((b, k) => (
            <Link key={b.label} href={b.href}
              className={`min-w-0 rounded-2xl p-4 md:p-6 border transition-colors ${k === 3 ? "bg-sun border-sun" : "bg-card border-line hover:border-ink"}`}>
              <span className="block display text-3xl md:text-5xl break-words">{b.label}</span>
              <span className="text-sm font-semibold opacity-70">{b.sub}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Encarts pub (Admin → Pubs & bannières) */}
      {adPromos.length > 0 && (
        <section className={`mx-auto max-w-7xl px-4 mt-16 grid gap-4 ${adPromos.length > 1 ? "lg:grid-cols-2" : ""}`} aria-label="Offres du moment">
          {adPromos.map((p) => <PromoBand key={p.id} promo={p} />)}
        </section>
      )}

      <ProductRow title="Nouveautés" hint="Les derniers arrivés en boutique" href="/boutique?tri=nouveautes#produits" products={latest} />
      <ProductRow title="En promotion" href="/boutique?promo=1#produits" products={deals} />

      {/* Les familles */}
      <section className="mx-auto max-w-7xl px-4 mt-20" aria-labelledby="familles">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 id="familles" className="display text-5xl sm:text-6xl md:text-8xl">Les familles</h2>
          <Link href="/boutique" className="shrink-0 text-sm font-semibold tracking-wide underline-offset-4 hover:underline">Toute la boutique →</Link>
        </div>
        <Families families={categories.map((c) => ({
          slug: c.slug, name: c.name, count: c._count.products, text: CATEGORY_HINT[c.slug] ?? c.description ?? "",
          image: c.image ?? products.find((p) => p.categoryId === c.id && p.images[0])?.images[0],
        }))} />
      </section>

      {/* Le portant */}
      {rail.length >= 2 && (
        <section className="mx-auto max-w-7xl px-4 mt-20" aria-labelledby="portant">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <h2 id="portant" className="display text-5xl sm:text-6xl md:text-8xl">Le portant</h2>
            <p className="max-w-sm text-muted">Les hauts du moment, sur cintre. Faites-les tourner, regardez le dos, puis ouvrez la fiche.</p>
          </div>
          <ClothingRail products={rail} />
        </section>
      )}

      {categories.map((c) => (
        <ProductRow key={c.id} title={c.name} hint={CATEGORY_HINT[c.slug]} href={`/boutique/${c.slug}`}
          products={products.filter((p) => p.categoryId === c.id)} />
      ))}

      <ProductRow title="Petits prix" hint="10 000 FCFA et moins" href="/boutique?budget=moins-10000#produits" products={small} />
      <ProductRow title="Dernières pièces" hint="Il en reste peu, la taille peut partir vite" href="/boutique" products={lastUnits} />

      {/* Achetez en confiance */}
      <section className="mx-auto max-w-7xl px-4 mt-20" aria-labelledby="confiance">
        <h2 id="confiance" className="display text-5xl md:text-7xl">Achetez en confiance.</h2>
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          {[
            ["Vérifié en boutique", "Chaque article est contrôlé avant de partir : modèle, taille, couleur et état. Ce que vous voyez est ce que vous recevez."],
            ["Paiement protégé", "Orange Money, MTN MoMo, Moov Money ou Wave via CinetPay. Votre commande n'est validée qu'après confirmation du paiement."],
            ["Échange sous 7 jours", `La taille ne va pas ? Échangez-la gratuitement dans l'une de nos boutiques : ${storeNames}.`],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl bg-card border border-line p-6">
              <h3 className="text-xl font-bold">{t}</h3>
              <p className="mt-2 text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Compte */}
      <section className="mx-auto max-w-7xl px-4 mt-16">
        <div className="rounded-3xl bg-cobalt text-white p-8 md:p-12 grid gap-6 md:grid-cols-[1.4fr_1fr] items-end">
          <div>
            <h2 className="display text-5xl md:text-7xl">Les nouveautés partent vite.</h2>
            <p className="mt-3 text-white/85 max-w-md">Avec un compte, retrouvez vos commandes, vos favoris et vos coordonnées de livraison sur tous vos appareils.</p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            {session?.user ? (
              <Link href="/commandes" className="btn bg-white text-ink hover:bg-white/85">Mes commandes</Link>
            ) : (
              <>
                <Link href="/inscription" className="btn bg-white text-ink hover:bg-white/85">Créer un compte</Link>
                <Link href="/connexion" className="btn border-[1.5px] border-white hover:bg-white hover:text-ink">Connexion</Link>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="mt-20"><Ticker items={settings.tickerConfiance} /></div>
    </>
  );
}
