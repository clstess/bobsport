"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useFavorites } from "@/store/favorites";
import { formatPrice } from "@/lib/format";

export function FavoritesView() {
  const { items, toggle } = useFavorites();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="mt-10 h-40 rounded-3xl bg-card animate-pulse" />;

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-3xl bg-card border border-line p-10">
        <p className="text-xl font-semibold">Aucun favori pour l&apos;instant.</p>
        <p className="mt-1 text-muted">Touchez le cœur sur un produit pour le retrouver ici, même sans compte.</p>
        <Link href="/boutique" className="btn btn-dark mt-6">Voir la boutique</Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-4 text-muted">{items.length} produit{items.length > 1 ? "s" : ""} gardé{items.length > 1 ? "s" : ""} sur cet appareil.</p>
      <ul className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10">
        {items.map((f) => (
          <li key={f.slug}>
            <Link href={`/produit/${f.slug}`} className="group block">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-card">
                {f.image && <Image src={f.image} alt={f.name} fill sizes="25vw" className="object-cover" />}
              </div>
              {f.category && <p className="mt-3 text-sm text-muted">{f.category}</p>}
              <p className="font-semibold group-hover:underline underline-offset-4">{f.name}</p>
              <p className="font-bold">{formatPrice(f.price)}</p>
            </Link>
            <div className="mt-3 flex gap-3 text-sm">
              <Link href={`/produit/${f.slug}`} className="font-semibold underline underline-offset-4">Choisir la taille</Link>
              <button onClick={() => toggle(f)} className="text-muted underline underline-offset-4">Retirer</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
