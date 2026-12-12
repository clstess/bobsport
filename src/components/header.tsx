import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Logo } from "./logo";
import { CartButton } from "./cart-button";
import { FavoritesLink } from "./favorites-link";
import { HeaderSearch } from "./header-search";
import { AllMenu } from "./all-menu";
import { NavBar } from "./nav-bar";
import { AccountMenu } from "./account-menu";
import { initials } from "@/lib/names";

/** En-tête en deux étages : recherche et compte en haut, rayons en dessous. */
export async function Header() {
  const [session, categories] = await Promise.all([
    auth(),
    prisma.category.findMany({
      orderBy: { position: "asc" },
      select: {
        name: true, slug: true, description: true,
        // 4 derniers articles en vente, pour le grand menu de chaque rayon
        products: { where: { active: true }, orderBy: { createdAt: "desc" }, take: 4, select: { slug: true, name: true, price: true, compareAtPrice: true, images: true } },
      },
    }),
  ]);
  const user = session?.user;
  // Infos à jour depuis la base (le nom ou l'e-mail ont pu changer dans les paramètres)
  const me = user ? await prisma.user.findUnique({ where: { id: user.id }, select: { name: true, firstName: true, lastName: true, email: true, role: true } }) : null;
  const isAdmin = me?.role === "ADMIN" || me?.role === "STAFF"; // accès à l'espace de gestion

  // Barre des rayons, en trois groupes : acheter vite, les rayons, découvrir BOBSPORT.
  const quick = [
    { href: "/", label: "Accueil", key: "accueil" },
    { href: "/boutique?tri=tendances#produits", label: "Tendances", key: "tendances" },
    { href: "/boutique?tri=nouveautes#produits", label: "Nouveautés", key: "nouveautes" },
    { href: "/boutique?promo=1#produits", label: "Promos", key: "promos", hot: true },
  ];
  const rayons = categories.map((c) => ({
    href: `/boutique/${c.slug}`, label: c.name, key: `rayon:${c.slug}`, description: c.description,
    products: c.products.map((p) => ({ slug: p.slug, name: p.name, price: p.price, compareAtPrice: p.compareAtPrice, image: p.images[0] ?? null })),
  }));
  const discover = [
    { href: "/collection", label: "Collection", key: "collection" },
    { href: "/magasins", label: "Nos boutiques", key: "boutiques" },
    { href: "/conditions", label: "Aide", key: "aide" },
  ];
  const homme = { href: "/boutique?genre=HOMME#produits", label: "Homme" };
  const mine = [
    { href: "/favoris", label: "Mes favoris" },
    { href: "/commandes", label: "Mes commandes" },
    { href: user ? "/compte" : "/connexion", label: user ? "Mon compte" : "Connexion" },
  ];
  const petitsPrix = { href: "/boutique?budget=moins-10000#produits", label: "Petits prix" };

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur">
      {/* Étage 1 */}
      <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap md:flex-nowrap items-center gap-x-6 gap-y-3">
        <Logo size={56} />
        <div className="order-last w-full md:order-none md:w-auto md:flex-1">
          <Suspense><HeaderSearch /></Suspense>
        </div>
        {isAdmin && <Link href="/admin" className="hidden lg:inline font-semibold text-cobalt">Admin</Link>}
        <div className="ml-auto md:ml-0 flex items-center gap-4 shrink-0">
          <FavoritesLink />
          <CartButton />
          {me ? (
            <AccountMenu initials={initials(me)} name={me.name} email={me.email} isAdmin={isAdmin} />
          ) : (
            <Link href="/connexion"
              className="inline-flex h-10 items-center rounded-full bg-ink px-4 text-sm font-bold text-white hover:bg-[#2a2a2a] whitespace-nowrap">
              <span className="hidden sm:inline">Inscription&nbsp;|&nbsp;</span>Connexion
            </Link>
          )}
        </div>
      </div>

      {/* Étage 2 : navigation (bande noire, grands menus des rayons) */}
      <NavBar
        quick={quick}
        rayons={rayons}
        discover={discover}
        all={
          <AllMenu groups={[
            { title: "Acheter", links: [...quick, homme, petitsPrix, ...rayons] },
            { title: "Découvrir BOBSPORT", links: discover },
            { title: "Mon espace", links: mine },
            ...(isAdmin ? [{ title: "Gestion", links: [{ href: "/admin", label: "Admin" }] }] : []),
          ]} />
        }
      />
    </header>
  );
}
