"use client";
import { useEffect, useMemo, useState } from "react";
import SneakerProductHero, { type SneakerLabels, type SneakerSize, type SneakerVariant, type SneakerView } from "@/components/ui/sneaker-product-hero";
import { useCart } from "@/store/cart";
import { useFavorites } from "@/store/favorites";
import { formatPrice } from "@/lib/format";
import { swatchFor, tintFor } from "@/lib/colors";
import { removeBackground } from "@/lib/remove-background";
import { clampScale } from "@/lib/display-scale";
import { recolor } from "@/lib/recolor";

type Props = {
  product: { id: string; slug: string; name: string; description: string; price: number; compareAtPrice: number | null; brand: string | null; images: string[]; displayScale?: number; colorHexes?: Record<string, string>; recolorPrecision?: number; material?: string | null; fit?: string | null };
  category: string;
  variants: { id: string; size: string; color: string; stock: number }[];
  rating: number;
  reviews: number;
};

/** Teinte du fond de fiche pour une couleur proposée : la couleur, ou le bleu BOBSPORT si elle est trop terne. */
function tintFromHex(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(r, g, b) - Math.min(r, g, b) < 40 ? "#5b7cff" : hex;
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "UNIQUE"];
const sizeRank = (s: string) => {
  const i = SIZE_ORDER.indexOf(s.toUpperCase());
  if (i >= 0) return i;
  const n = parseFloat(s);
  return Number.isNaN(n) ? 999 : 100 + n;
};

const FR: Partial<SneakerLabels> = {
  size: "TAILLE",
  reviews: "AVIS",
  price: "PRIX",
  colour: "COULEUR",
  addToCart: "AU PANIER",
  soldOut: "ÉPUISÉ",
  added: "AJOUTÉ",
  saveToFavourites: "Ajouter aux favoris",
  saved: "Ajouté aux favoris",
  removed: "Retiré des favoris",
  soldOutInColour: "Épuisé dans cette couleur",
  onlyLeft: (n, size) => `Plus que ${n} en taille ${size}`,
  inStock: "En stock · livré sous 48 h à Abidjan",
  holdToZoom: "Maintenir pour zoomer",
  tapToView: "Toucher pour voir les photos",
  sizeNote: (size) => `taille ${size}`,
  sizeAria: (size, out) => (out ? `Taille ${size}, épuisée` : `Taille ${size}`),
  viewPhoto: (label) => `Voir : ${label}`,
  viewAll: (n) => `Voir les ${n} photos`,
  photos: (title) => `Photos de ${title}`,
  closePhotos: "Fermer les photos",
  previousPhoto: "Photo précédente",
  nextPhoto: "Photo suivante",
  photo: "Photo",
  inColour: (title, colour) => `${title}, coloris ${colour}`,
  starsAria: (v) => `${v} sur 5`,
};

/** Fiche produit animée : relie le composant SneakerProductHero aux données, au panier et aux favoris BOBSPORT. */
export function ProductHero({ product, category, variants, rating, reviews }: Props) {
  const addToCart = useCart((s) => s.add);
  const favs = useFavorites((s) => s.items);
  const toggleFav = useFavorites((s) => s.toggle);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Photos sans leur fond, calculées dans le navigateur. Si c'est long (connexion lente), la photo d'origine
  // s'affiche au bout de 6 s, puis est remplacée par la version détourée dès qu'elle est prête.
  const [images, setImages] = useState<string[] | null>(null);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => alive && setImages((cur) => cur ?? product.images), 6000);
    Promise.all(product.images.map((src) => removeBackground(src, 38, 1800))).then((imgs) => { if (alive) setImages(imgs); });
    return () => { alive = false; clearTimeout(t); };
  }, [product.images]);

  const photos = images ?? product.images;

  // Couleurs proposées : la photo principale repeinte dans chaque teinte réglée dans l'admin.
  const hexes = product.colorHexes ?? {};
  const hexKey = JSON.stringify(hexes);
  const [painted, setPainted] = useState<Record<string, string>>({});
  useEffect(() => {
    const base = images?.[0];
    const list = Object.entries(hexes).filter(([name]) => variants.some((v) => v.color === name));
    if (!base || !list.length) return;
    let alive = true;
    Promise.all(list.map(([name, hex]) => recolor(base, hex, product.recolorPrecision ?? 60).then((u) => [name, u] as const)))
      .then((done) => alive && setPainted(Object.fromEntries(done)));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images, hexKey, product.recolorPrecision, variants]);
  const { heroVariants, sizes } = useMemo(() => {
    const colors = [...new Set(variants.map((v) => v.color))];
    const sizeLabels = [...new Set(variants.map((v) => v.size))].sort((a, b) => sizeRank(a) - sizeRank(b));

    // Galerie : les vraies photos ; avec une seule photo, des cadrages de détail.
    const views: SneakerView[] =
      photos.length > 1
        ? photos.map((src, i) => ({ src, label: i === 0 ? "Vue d'ensemble" : `Photo ${i + 1}` }))
        : photos[0]
          ? [
              { src: photos[0], label: "Vue d'ensemble" },
              { src: photos[0], label: "Détail", zoom: 1.8 },
              { src: photos[0], label: "Détail haut", focus: [0.5, 0.3], zoom: 1.8 },
              { src: photos[0], label: "Détail bas", focus: [0.5, 0.72], zoom: 1.8 },
            ]
          : [];

    const heroVariants: SneakerVariant[] = colors.map((color) => {
      const stock: Record<string, number> = {};
      for (const s of sizeLabels) stock[s] = variants.find((v) => v.color === color && v.size === s)?.stock ?? 0;
      // Une seule photo principale par produit ; repeinte si la couleur a une teinte réglée dans l'admin.
      const own = painted[color];
      const src = own ?? photos[0] ?? "";
      const hex = hexes[color];
      const gallery = own ? [{ src: own, label: "Vue d'ensemble" }, ...views.slice(1).map((v) => ({ ...v, src: v.src === photos[0] ? own : v.src }))] : views;
      return { name: color, swatch: hex ?? swatchFor(color), tint: hex ? tintFromHex(hex) : tintFor(color), src, gallery, stock };
    });
    const sizes: SneakerSize[] = sizeLabels.map((label) => ({ label }));
    return { heroVariants, sizes };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variants, photos, painted, hexKey]);

  const sale = product.compareAtPrice && product.compareAtPrice > product.price
    ? ` · −${Math.round((1 - product.price / product.compareAtPrice) * 100)} %`
    : "";
  const liked = mounted && favs.some((f) => f.slug === product.slug);

  if (heroVariants.length === 0) return null;
  if (!images) return <div aria-busy="true" className="animate-pulse bg-concrete/60" style={{ minHeight: "min(88svh, 780px)" }} />;

  return (
    <SneakerProductHero
      key={mounted ? "client" : "server"}
      variants={heroVariants}
      eyebrow={`${product.brand ? `${product.brand} · ` : ""}${category}${sale}`}
      title={product.name}
      description={product.description}
      sizes={sizes}
      price={product.price}
      rating={rating}
      reviews={reviews}
      formatPrice={formatPrice}
      lowStock={3}
      toast="Panier mis à jour"
      likeColor="#e8321f"
      labels={FR}
      defaultLiked={liked}
      height="min(88svh, 780px)"
      transparentBackdrop
      descriptionLabel="DESCRIPTION"
      details={[
        product.material ? { label: "Matière", value: product.material } : null,
        product.fit ? { label: "Taille et coupe", value: product.fit } : null,
      ].filter((d): d is { label: string; value: string } => !!d)}
      style={{ ["--snp-scale" as string]: String(clampScale(product.displayScale ?? 100) / 100) }}
      onLikeChange={() => toggleFav({ slug: product.slug, name: product.name, price: product.price, image: product.images[0], category })}
      onAddToCart={({ variant, size, price }) => {
        const v = variants.find((x) => x.color === variant.name && x.size === size);
        if (!v) return;
        addToCart({
          variantId: v.id, productId: product.id, slug: product.slug, name: product.name, image: product.images[0],
          size: v.size, color: v.color, price, quantity: 1, maxStock: v.stock,
        });
      }}
    />
  );
}
