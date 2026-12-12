"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useCart } from "@/store/cart";

type Variant = { id: string; size: string; color: string; stock: number };
type Props = { product: { id: string; slug: string; name: string; price: number; image?: string }; variants: Variant[] };

export function AddToCart({ product, variants }: Props) {
  const add = useCart((s) => s.add);
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color))], [variants]);
  const [color, setColor] = useState(colors[0]);
  const sizes = variants.filter((v) => v.color === color);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0].size : null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.color === color && v.size === size);
  const canAdd = !!variant && variant.stock > 0;

  function onAdd() {
    if (!variant) return;
    add({
      variantId: variant.id, productId: product.id, slug: product.slug, name: product.name, image: product.image,
      size: variant.size, color: variant.color, price: product.price, quantity: qty, maxStock: variant.stock,
    });
    setAdded(true);
  }

  return (
    <div className="space-y-6">
      {colors.length > 1 && (
        <fieldset>
          <legend className="font-bold mb-2">Couleur : <span className="font-normal">{color}</span></legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button key={c} type="button" onClick={() => { setColor(c); setSize(null); setAdded(false); }} aria-pressed={c === color}
                className={`rounded-full border-[1.5px] px-4 py-2 font-semibold ${c === color ? "bg-ink text-white border-ink" : "border-line"}`}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="font-bold mb-2">Taille</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((v) => (
            <button key={v.id} type="button" disabled={v.stock === 0} onClick={() => { setSize(v.size); setQty(1); setAdded(false); }}
              aria-pressed={v.size === size}
              className={`min-w-14 h-12 px-3 rounded-xl border-[1.5px] font-semibold disabled:opacity-35 disabled:line-through ${v.size === size ? "bg-ink text-white border-ink" : "border-line hover:border-ink"}`}>
              {v.size}
            </button>
          ))}
        </div>
        {variant && variant.stock > 0 && variant.stock <= 3 && <p className="mt-2 text-sm text-danger font-semibold">Plus que {variant.stock} en stock</p>}
      </fieldset>
      <div className="flex gap-3">
        <div className="flex items-center rounded-full border-[1.5px] border-line h-12">
          <button type="button" className="w-11 h-full text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Diminuer la quantité">−</button>
          <span className="w-8 text-center font-semibold" aria-live="polite">{qty}</span>
          <button type="button" className="w-11 h-full text-xl" onClick={() => setQty((q) => Math.min(variant?.stock ?? 1, q + 1))} aria-label="Augmenter la quantité">+</button>
        </div>
        <button type="button" onClick={onAdd} disabled={!canAdd} className="btn btn-primary flex-1">
          {!size ? "Choisissez une taille" : canAdd ? "Ajouter au panier" : "Épuisé"}
        </button>
      </div>
      {added && (
        <p role="status" className="rounded-2xl bg-card px-5 py-4 flex items-center justify-between gap-4">
          <span>Ajouté au panier.</span>
          <Link href="/panier" className="font-semibold underline underline-offset-4">Voir le panier</Link>
        </p>
      )}
    </div>
  );
}
