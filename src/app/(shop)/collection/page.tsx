import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/breadcrumb";
import { CollectionCarousel } from "@/components/collection-carousel";
import { CountUp } from "@/components/count-up";
import { Faq } from "@/components/faq";
import { SectionNav } from "@/components/section-nav";
import { Ticker } from "@/components/ticker";
import { getSettings } from "@/lib/promos";

export const metadata: Metadata = { title: "Collection", description: "Ce que BOBSPORT met en rayon, et comment on le choisit." };
export const revalidate = 60;

export default async function CollectionPage() {
  const [products, stores] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      include: { category: true, variants: { select: { stock: true } } },
      orderBy: [{ category: { position: "asc" } }, { featured: "desc" }, { name: "asc" }],
    }),
    prisma.store.count({ where: { active: true } }),
  ]);
  const pieces = products.map((p) => ({
    slug: p.slug, name: p.name, price: p.price, description: p.description, image: p.images[0],
    category: p.category.name, material: p.material, fit: p.fit, stock: p.variants.reduce((n, v) => n + v.stock, 0),
  }));
  const heroImgs = products.filter((p) => p.images[0]).slice(0, 3);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-8"><Breadcrumb items={[{ label: "Collection" }]} /></div>

      <section className="mx-auto max-w-7xl px-4 pt-8 grid gap-10 lg:grid-cols-[1fr_1.1fr] items-center">
        <div>
          <p className="font-semibold text-muted">La sélection</p>
          <h1 className="display text-5xl sm:text-7xl md:text-8xl lg:text-9xl mt-2">Ce qu&apos;on met en rayon, et pourquoi.</h1>
          <p className="mt-6 text-lg max-w-md">Des pièces qu&apos;on a portées avant de les vendre, pour le terrain, la salle ou la ville. Pas de remplissage.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#pieces" className="btn btn-dark">Voir les pièces</a>
            <Link href="/boutique" className="btn btn-ghost">Commander</Link>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {heroImgs.map((p, i) => (
            <div key={p.id} className={`relative aspect-[3/4] rounded-3xl overflow-hidden bg-card ${i === 1 ? "translate-y-8" : ""}`}>
              <Image src={p.images[0]} alt={p.name} fill priority sizes="20vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      <section id="pieces" className="mx-auto max-w-7xl px-4 mt-28 scroll-mt-24">
        <h2 className="display text-5xl sm:text-6xl md:text-7xl">Les pièces</h2>
        <p className="mt-3 max-w-xl text-lg text-muted">Toute la sélection, une pièce à la fois : matière, taille, stock disponible.</p>
        <div className="mt-8"><CollectionCarousel pieces={pieces} /></div>
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-28 grid gap-8 lg:grid-cols-2">
        <div>
          <p className="font-semibold text-muted">Notre parti pris</p>
          <h2 className="display text-5xl sm:text-6xl md:text-7xl mt-2">Acheter moins, porter longtemps.</h2>
        </div>
        <p className="text-lg self-end max-w-xl">
          Un maillot qui se déforme au troisième lavage coûte plus cher qu&apos;il n&apos;en a l&apos;air. On préfère garder moins de
          références, vérifier la matière, la coupe et les finitions avant la mise en rayon, et afficher un prix qui ne change
          pas entre la page et la livraison.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-16">
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line rounded-3xl overflow-hidden border border-line">
          {[[pieces.length, "Produits en rayon"], [stores, "Boutiques à Abidjan"], [4, "Contrôles avant le rayon"], [48, "Heures pour livrer Abidjan"]].map(([v, l]) => (
            <div key={l as string} className="bg-card p-6">
              <dd className="display text-5xl sm:text-7xl"><CountUp value={v as number} /></dd>
              <dt className="mt-1 text-muted">{l}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-28">
        <h2 className="display text-5xl sm:text-6xl md:text-7xl max-w-3xl">Quatre contrôles avant le rayon.</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            ["On porte avant de vendre", "Chaque modèle est porté par l'équipe : à l'entraînement, au match, en ville."],
            ["On teste la matière", "Chaleur, transpiration, lavages répétés : ce qui ne tient pas l'humidité d'Abidjan ne passe pas."],
            ["On vérifie les tailles", "Chaque taille est essayée pour que le guide corresponde à ce que vous recevez."],
            ["On affiche le vrai stock", "Le site montre ce qui est en boutique. On ne vend pas ce qu'on n'a pas."],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-3xl bg-card border border-line p-6">
              <span className="display text-5xl sm:text-6xl text-cobalt">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-4 text-xl font-bold">{t}</h3>
              <p className="mt-2 text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-28">
        <h2 className="display text-5xl sm:text-6xl md:text-7xl max-w-3xl">Des matières choisies pour durer.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ["Coton épais 220 g", "T-shirts", "Garde sa forme et son col après des dizaines de lavages."],
            ["Mesh respirant", "Sneakers et maillots", "Laisse passer l'air quand il fait 32 °C et que ça court."],
            ["Acier inoxydable", "Bijoux", "Ne noircit pas, ne verdit pas la peau, supporte l'eau et la sueur."],
          ].map(([m, use, d]) => (
            <div key={m} className="rounded-3xl bg-ink text-white p-6">
              <p className="text-sm text-white/60">{use}</p>
              <h3 className="display text-5xl mt-2">{m}</h3>
              <p className="mt-4 text-white/80">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-28 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <h2 className="display text-5xl sm:text-6xl md:text-7xl">Trois gestes qui font durer.</h2>
        <ul className="space-y-4">
          {[
            ["Laver à 30 °C, à l'envers", "Les maillots et le textile technique gardent leurs couleurs et leur élasticité."],
            ["Sécher à l'ombre, à plat", "Le soleil direct jaunit le blanc et durcit les semelles."],
            ["Essuyer les bijoux après la sueur", "Un chiffon sec suffit. Pas de produit ménager."],
          ].map(([t, d]) => (
            <li key={t} className="rounded-2xl bg-card border border-line p-5">
              <h3 className="font-bold text-lg">{t}</h3>
              <p className="text-muted">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-3xl px-4 mt-28">
        <h2 className="display text-5xl sm:text-6xl md:text-7xl mb-8">Questions</h2>
        <Faq items={[
          ["Les produits reviennent-ils en stock ?", "Les basiques (t-shirts, shorts, sacs) oui, régulièrement. Les éditions spéciales comme les maillots ne sont pas toujours réassorties : le stock affiché est le stock réel."],
          ["Comment choisir ma taille ?", "Chaque fiche produit indique la coupe. En cas de doute, passez en boutique pour essayer, ou commandez : l'échange de taille est gratuit sous 7 jours."],
          ["Les photos correspondent-elles aux produits ?", "Oui. Les photos sont celles des articles vendus en boutique, sans retouche de couleur."],
        ]} />
      </section>

      <section className="mx-auto max-w-7xl px-4 mt-28 text-center">
        <h2 className="display text-5xl sm:text-6xl md:text-8xl max-w-4xl mx-auto">Peu de modèles. Beaucoup d&apos;attention sur chacun.</h2>
        <p className="mt-4 text-lg text-muted">Les nouveautés partent vite. Créez un compte pour suivre vos commandes et vos favoris.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/boutique" className="btn btn-dark">Voir la boutique</Link>
          <Link href="/inscription" className="btn btn-ghost">Créer un compte</Link>
        </div>
      </section>

      <SectionNav prev={{ href: "/", title: "Accueil", hint: "Le point de départ" }} next={{ href: "/boutique", title: "Boutique", hint: "Commander une pièce" }} />
      <div className="mt-24"><Ticker items={(await getSettings()).tickerConfiance} /></div>
    </>
  );
}
