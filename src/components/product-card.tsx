"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";
import { removeBackground } from "@/lib/remove-background";
import { useFavorites } from "@/store/favorites";
import { scaledFrame } from "@/lib/display-scale";

export type CardProduct = {
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  material?: string | null;
  fit?: string | null;
  category?: { name: string } | null;
  totalStock?: number;
  sold?: number;
  displayScale?: number;
};

/**
 * Carte produit façon place de marché : la photo posée directement sur la page (fond retiré),
 * un cœur en haut à droite, une étiquette grise d'info, le nom sur deux lignes, une mention grise
 * et le prix en grand.
 */
export function ProductCard({ product, priority = false }: { product: CardProduct; priority?: boolean; index?: string }) {
  const [src, setSrc] = useState(product.images[0]);
  useEffect(() => {
    let alive = true;
    if (product.images[0]) removeBackground(product.images[0], 38, 1200).then((s) => alive && setSrc(s));
    return () => { alive = false; };
  }, [product.images]);

  const sale = !!product.compareAtPrice && product.compareAtPrice > product.price;
  const stock = product.totalStock;
  const soldOut = stock === 0;
  const low = typeof stock === "number" && stock > 0 && stock <= 5;

  // L'étiquette grise : l'info la plus utile pour ce produit
  const tag = soldOut
    ? "Épuisé"
    : sale
      ? `Avant : ${formatPrice(product.compareAtPrice!)}`
      : product.sold
        ? `${product.sold} vendu${product.sold > 1 ? "s" : ""}`
        : low
          ? `Plus que ${stock}`
          : "En stock";

  return (
    <article className="group relative">
      <Link href={`/produit/${product.slug}`} className="block rounded-lg focus-visible:outline-offset-4">
        <div className="relative aspect-[4/3]">
          {src && (
            // Taille réglée par article (Admin → Photos & tailles)
            <div style={scaledFrame(product.displayScale ?? 100)}>
              <Image
                src={src}
                alt={product.name}
                fill
                priority={priority}
                unoptimized={src.startsWith("blob:")}
                sizes="(min-width: 1280px) 16vw, (min-width: 768px) 25vw, 50vw"
                className={`object-contain object-bottom transition-transform duration-300 group-hover:-translate-y-1 ${soldOut ? "opacity-40 grayscale" : ""}`}
              />
            </div>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className={`rounded px-2 py-1 text-xs font-medium ${soldOut ? "bg-ink text-white" : sale ? "bg-sun/40" : low ? "bg-danger/10 text-danger" : "bg-concrete"}`}>
            {tag}
          </span>
          {!soldOut && (
            <span className="grid h-6 w-6 place-items-center rounded bg-concrete text-ink" title="Livré en 48 h à Abidjan" aria-label="Livré en 48 h à Abidjan">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
                <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
              </svg>
            </span>
          )}
        </div>
        <h3 className="mt-3 text-[0.95rem] leading-snug line-clamp-2 min-h-[2.6em] group-hover:underline underline-offset-2">{product.name}</h3>
        <p className="mt-1 text-sm text-muted">Neuf &amp; vérifié</p>
        <p className="mt-0.5 flex items-baseline gap-2">
          <span className="text-xl font-bold tracking-tight whitespace-nowrap">{formatPrice(product.price)}</span>
          {sale && <span className="text-xs font-semibold text-danger whitespace-nowrap">−{Math.round((1 - product.price / product.compareAtPrice!) * 100)} %</span>}
        </p>
      </Link>
      <CardHeart product={product} />
    </article>
  );
}

/** Cœur fin en haut à droite, sans pastille, comme sur les places de marché. */
function CardHeart({ product }: { product: CardProduct }) {
  const items = useFavorites((s) => s.items);
  const toggle = useFavorites((s) => s.toggle);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const active = mounted && items.some((i) => i.slug === product.slug);
  return (
    <button
      type="button"
      onClick={() => toggle({ slug: product.slug, name: product.name, price: product.price, image: product.images[0], category: product.category?.name })}
      aria-pressed={active}
      aria-label={active ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`}
      className="absolute right-0 top-0 grid h-8 w-8 place-items-center transition-transform active:scale-90"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill={active ? "#e8321f" : "none"} stroke={active ? "#e8321f" : "currentColor"} strokeWidth="1.8">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    </button>
  );
}
