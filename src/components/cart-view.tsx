"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart, cartSubtotal } from "@/store/cart";
import { formatPrice } from "@/lib/format";

export function CartView() {
  const { items, setQuantity, remove } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="mt-10 h-40 rounded-3xl bg-card animate-pulse" />;

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-3xl bg-card p-10">
        <p className="text-xl font-semibold">Votre panier est vide.</p>
        <p className="mt-1 text-muted">Ajoutez des articles depuis la boutique pour passer commande.</p>
        <Link href="/boutique" className="btn btn-primary mt-6">Voir la boutique</Link>
      </div>
    );
  }

  const subtotal = cartSubtotal(items);

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((i) => (
          <li key={i.variantId} className="py-5 flex gap-4">
            <Link href={`/produit/${i.slug}`} className="relative h-20 w-20 sm:h-28 sm:w-28 shrink-0 rounded-xl overflow-hidden bg-card">
              {i.image && <Image src={i.image} alt={i.name} fill sizes="(min-width: 640px) 112px, 80px" className="object-cover" />}
            </Link>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                <Link href={`/produit/${i.slug}`} className="min-w-0 break-words font-semibold hover:underline">{i.name}</Link>
                <span className="font-bold shrink-0">{formatPrice(i.price * i.quantity)}</span>
              </div>
              <p className="text-sm text-muted">{i.color} · Taille {i.size}</p>
              <div className="mt-3 flex items-center gap-4">
                <div className="flex items-center rounded-full border-[1.5px] border-line h-10">
                  <button className="w-9 h-full" onClick={() => setQuantity(i.variantId, i.quantity - 1)} aria-label={`Diminuer ${i.name}`}>−</button>
                  <span className="w-7 text-center font-semibold">{i.quantity}</span>
                  <button className="w-9 h-full" onClick={() => setQuantity(i.variantId, i.quantity + 1)} aria-label={`Augmenter ${i.name}`}>+</button>
                </div>
                <button onClick={() => remove(i.variantId)} className="text-sm underline underline-offset-4">Retirer</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="rounded-3xl bg-card p-6 self-start lg:sticky lg:top-32">
        <h2 className="font-bold text-lg">Récapitulatif</h2>
        <dl className="mt-4 space-y-2">
          <div className="flex justify-between"><dt>Sous-total</dt><dd className="font-semibold">{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between text-muted"><dt>Livraison</dt><dd>Calculée à l&apos;étape suivante</dd></div>
        </dl>
        <Link href="/commande" className="btn btn-primary w-full mt-6">Passer la commande</Link>
        <Link href="/boutique" className="block text-center mt-4 underline underline-offset-4">Continuer mes achats</Link>
      </aside>
    </div>
  );
}
