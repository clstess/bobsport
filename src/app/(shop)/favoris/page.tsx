import type { Metadata } from "next";
import { Breadcrumb } from "@/components/breadcrumb";
import { FavoritesView } from "@/components/favorites-view";
import { SectionNav } from "@/components/section-nav";

export const metadata: Metadata = { title: "Mes favoris", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-8"><Breadcrumb items={[{ label: "Favoris" }]} /></div>
      <section className="mx-auto max-w-7xl px-4 pt-8">
        <h1 className="display text-6xl sm:text-8xl md:text-[10rem]">Favoris</h1>
        <FavoritesView />
      </section>
      <SectionNav prev={{ href: "/boutique", title: "Boutique", hint: "Commander une pièce" }} next={{ href: "/panier", title: "Panier", hint: "Finaliser la commande" }} />
    </>
  );
}
