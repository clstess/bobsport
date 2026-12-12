"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { removeBackground } from "@/lib/remove-background";
import { formatPrice } from "@/lib/format";
import ClothingRailHero, { type ClothingRailHeroLabels, type RailGarment } from "@/components/ui/product-rail-gallery";
import { garmentKind } from "@/lib/garment";

export type RailProduct = {
  slug: string;
  name: string;
  price: number;
  description: string;
  material: string | null;
  fit: string | null;
  color: string;   // nom de la couleur (variante)
  swatch: string;  // teinte CSS
  image?: string | null; // vraie photo du produit ; sans photo, le vêtement est dessiné
};

const LABELS: ClothingRailHeroLabels = { front: "Devant", back: "Dos", close: "Fermer", show: "Voir", view: "Voir l'article" };

export function ClothingRail({ products }: { products: RailProduct[] }) {
  // Vraies photos : fond retiré et recadrées avant d'être accrochées au cintre.
  const photos = [...new Set(products.map((p) => p.image).filter((x): x is string => !!x))];
  const key = photos.join("|");
  const [ready, setReady] = useState<Record<string, string> | null>(photos.length ? null : {});
  useEffect(() => {
    if (!photos.length) { setReady({}); return; }
    let alive = true;
    // 4 s au plus : passé ce délai, on garde les photos telles quelles
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), 4000));
    Promise.all(photos.map((src) => Promise.race([removeBackground(src, 38, 900), timeout]).then((out) => [src, out ?? src] as const)))
      .then((list) => alive && setReady(Object.fromEntries(list)));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const items: RailGarment[] = products.flatMap((p) => {
    const kind = garmentKind(p.name);
    if (!kind) return [];
    return [{
      id: `${p.slug}-${p.color}`,
      name: `${p.name} · ${p.color}`,
      kind,
      color: p.swatch,
      tag: formatPrice(p.price),
      description: p.description,
      details: [p.material, p.fit].filter(Boolean) as string[],
      href: `/produit/${p.slug}`,
      image: p.image ? ready?.[p.image] ?? p.image : undefined,
    }];
  }).slice(0, 10);

  if (items.length < 2) return null;
  // Le temps de préparer les photos : un emplacement de même hauteur, sans saut de mise en page
  if (!ready) return <div className="h-[560px] rounded-3xl border border-line bg-card animate-pulse" aria-busy="true" aria-label="Chargement du portant" />;
  return (
    <ClothingRailHero
      items={items}
      hanger="wood"
      labels={LABELS}
      caption="Faites glisser les cintres le long du portant, touchez ou cliquez une pièce pour voir le dos."
      autoplay
      className="rounded-3xl bg-card border border-line"
      action={<Link href="/boutique/vetements" className="btn btn-dark">Voir tous les vêtements</Link>}
    />
  );
}
