import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ProductHero } from "@/components/product-hero";
import { readColorHexes } from "@/lib/colors";
import { Breadcrumb } from "@/components/breadcrumb";
import { ProductRow } from "@/components/product-row";
import { getSoldCounts } from "@/lib/sales";
import { ReviewForm } from "@/components/review-form";
import { formatDate, formatPrice } from "@/lib/format";

type Params = Promise<{ slug: string }>;

async function getProduct(slug: string) {
  return prisma.product.findFirst({
    where: { slug, active: true },
    include: {
      category: true,
      variants: { orderBy: [{ color: "asc" }, { size: "asc" }] },
      reviews: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Produit introuvable" };
  return { title: p.name, description: p.description.slice(0, 155), openGraph: { images: p.images.slice(0, 1) } };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [product, session] = await Promise.all([getProduct(slug), auth()]);
  if (!product) notFound();

  // Lignes de produits en bas de page : même rayon, même gamme de prix, les plus demandés.
  const others = await prisma.product.findMany({
    where: { active: true, NOT: { id: product.id } },
    include: { category: true, variants: { select: { stock: true } } },
    orderBy: { createdAt: "desc" },
  });
  const sold = await getSoldCounts(others.map((p) => p.id));
  const pool = others.map((p) => ({ ...p, totalStock: p.variants.reduce((n, v) => n + v.stock, 0), sold: sold.get(p.id) ?? 0 }));
  const shown = new Set<string>();
  const take = (list: typeof pool, n = 12) => { const out = list.filter((p) => !shown.has(p.id)).slice(0, n); out.forEach((p) => shown.add(p.id)); return out; };
  const inStockFirst = (a: { totalStock: number }, b: { totalStock: number }) => Number(b.totalStock > 0) - Number(a.totalStock > 0);

  const sameCategory = take(pool.filter((p) => p.categoryId === product.categoryId).sort((a, b) => inStockFirst(a, b) || b.sold - a.sold));
  const gap = (p: { price: number }) => Math.abs(p.price - product.price) / product.price;
  const samePrice = take(pool.filter((p) => p.categoryId !== product.categoryId && gap(p) <= 0.4).sort((a, b) => inStockFirst(a, b) || gap(a) - gap(b)));
  const popular = take([...pool].sort((a, b) => inStockFirst(a, b) || b.sold - a.sold || Number(b.featured) - Number(a.featured)));
  const anySales = popular.some((p) => p.sold > 0);
  const rows = [
    { title: `Dans le même rayon`, hint: product.category.name, href: `/boutique/${product.category.slug}`, products: sameCategory },
    { title: "Dans la même gamme de prix", hint: `Autour de ${formatPrice(product.price)}`, href: undefined, products: samePrice },
    { title: anySales ? "Les plus demandés" : "À découvrir aussi", hint: anySales ? "Ce que nos clients commandent le plus" : "D'autres pièces de la boutique", href: "/boutique?tri=tendances#produits", products: popular },
  ].filter((r) => r.products.length >= 2);
  const avg = product.reviews.length ? product.reviews.reduce((n, r) => n + r.rating, 0) / product.reviews.length : null;
  const alreadyReviewed = !!session?.user && product.reviews.some((r) => r.userId === session.user.id);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images,
    brand: product.brand ?? "BOBSPORT",
    offers: { "@type": "Offer", priceCurrency: "XOF", price: product.price, availability: product.variants.some((v) => v.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-4">
        <Breadcrumb items={[{ label: "Boutique", href: "/boutique" }, { label: product.category.name, href: `/boutique/${product.category.slug}` }, { label: product.name }]} />
        <h1 className="sr-only">{product.name}</h1>
      </div>

      {/* Vitrine animée : couleurs, tailles, stock, prix, avis, panier, favoris */}
      <ProductHero
        product={{ id: product.id, slug: product.slug, name: product.name, description: product.description, price: product.price, compareAtPrice: product.compareAtPrice, brand: product.brand, images: product.images, displayScale: product.displayScale, colorHexes: readColorHexes(product.colorHexes), recolorPrecision: product.recolorPrecision, material: product.material, fit: product.fit }}
        category={product.category.name}
        variants={product.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, stock: v.stock }))}
        rating={avg ?? 0}
        reviews={product.reviews.length}
      />

    <div className="mx-auto max-w-7xl px-4">
      <section className="mt-12 grid gap-4 md:grid-cols-3" aria-label="Détails du produit">
        <dl className="rounded-2xl bg-card border border-line p-5 space-y-3">
          <div><dt className="text-sm text-muted">Matière</dt><dd className="font-semibold">{product.material ?? "—"}</dd></div>
          <div><dt className="text-sm text-muted">Taille et coupe</dt><dd className="font-semibold">{product.fit ?? "—"}</dd></div>
        </dl>
        <div className="rounded-2xl bg-card border border-line p-5 text-sm space-y-2">
          <p><strong>Livraison :</strong> 24–48 h à Abidjan, frais selon la ville.</p>
          <p><strong>Retrait gratuit</strong> à Angré, Zone 4 ou Valon.</p>
          <p><strong>Échange</strong> sous 7 jours, article non porté avec étiquette.</p>
        </div>
        <div className="rounded-2xl bg-ink text-white p-5 flex flex-col justify-between gap-4">
          <p className="text-white/80">Paiement Orange Money, MTN MoMo, Moov Money ou Wave.</p>
          <Link href="/panier" className="btn bg-white text-ink hover:bg-white/85 self-start">Voir mon panier</Link>
        </div>
      </section>

      <section id="avis" className="mt-24 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 className="display text-5xl">Avis clients</h2>
          {session?.user ? (
            alreadyReviewed ? <p className="mt-4 text-muted">Merci, votre avis est publié.</p> : <ReviewForm productId={product.id} slug={product.slug} />
          ) : (
            <p className="mt-4"><Link href={`/connexion?callbackUrl=/produit/${product.slug}`} className="underline underline-offset-4 font-semibold">Connectez-vous</Link> pour donner votre avis.</p>
          )}
        </div>
        <ul className="space-y-6">
          {product.reviews.length === 0 && <li className="text-muted">Pas encore d&apos;avis sur ce produit.</li>}
          {product.reviews.map((r) => (
            <li key={r.id} className="border-b border-line pb-6">
              <p className="font-semibold">{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span> <span className="sr-only">{r.rating} sur 5</span></p>
              <p className="mt-2">{r.comment}</p>
              <p className="mt-2 text-sm text-muted">{r.user.name} · {formatDate(r.createdAt)}</p>
            </li>
          ))}
        </ul>
      </section>

    </div>

      {/* Autres lignes de produits */}
      {rows.length > 0 && (
        <div className="mt-12" aria-label="Autres produits">
          {rows.map((r) => <ProductRow key={r.title} title={r.title} hint={r.hint} href={r.href} products={r.products} />)}
        </div>
      )}
    </>
  );
}
