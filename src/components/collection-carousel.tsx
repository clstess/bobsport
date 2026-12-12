"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";

export type Piece = {
  slug: string; name: string; price: number; description: string; image?: string;
  category: string; material: string | null; fit: string | null; stock: number;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Carrousel des pièces : onglets, compteur, flèches, glisser au doigt (scroll-snap). */
export function CollectionCarousel({ pieces }: { pieces: Piece[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const n = Math.max(0, Math.min(pieces.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4" role="tablist" aria-label="Choisir une pièce">
        {pieces.map((p, i) => (
          <button key={p.slug} role="tab" aria-selected={i === index} onClick={() => go(i)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${i === index ? "bg-ink text-white" : "bg-card border border-line"}`}>
            {p.name}
          </button>
        ))}
      </div>

      <div ref={track} className="mt-6 flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-live="polite">
        {pieces.map((p, i) => (
          <article key={p.slug} className="w-full shrink-0 snap-start grid gap-6 md:grid-cols-[1.1fr_1fr] items-center" aria-label={`${pad(i + 1)} sur ${pad(pieces.length)} : ${p.name}`}>
            <div className="relative aspect-square rounded-3xl overflow-hidden bg-card">
              {p.image && <Image src={p.image} alt={p.name} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />}
            </div>
            <div className="md:pr-6">
              <p className="text-muted font-semibold">{pad(i + 1)} / {pad(pieces.length)} · {p.category}</p>
              <h3 className="display text-5xl sm:text-6xl md:text-7xl mt-2">{p.name}</h3>
              <p className="mt-2 text-2xl font-bold">{formatPrice(p.price)}</p>
              <p className="mt-4 max-w-md">{p.description}</p>
              <dl className="mt-6 divide-y divide-line border-y border-line">
                {p.material && <div className="flex justify-between gap-6 py-3"><dt className="text-muted">Matière</dt><dd className="text-right font-semibold">{p.material}</dd></div>}
                {p.fit && <div className="flex justify-between gap-6 py-3"><dt className="text-muted">Taille</dt><dd className="text-right font-semibold">{p.fit}</dd></div>}
                <div className="flex justify-between gap-6 py-3"><dt className="text-muted">Stock</dt><dd className="text-right font-semibold">{p.stock === 0 ? "Épuisé" : `${p.stock} disponibles`}</dd></div>
              </dl>
              <Link href={`/produit/${p.slug}`} className="btn btn-primary mt-6">Commander →</Link>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button onClick={() => go(index - 1)} disabled={index === 0} className="h-12 w-12 rounded-full border-[1.5px] border-ink text-xl disabled:opacity-30" aria-label="Pièce précédente">←</button>
        <span className="font-semibold tabular-nums">{pad(index + 1)} / {pad(pieces.length)}</span>
        <button onClick={() => go(index + 1)} disabled={index === pieces.length - 1} className="h-12 w-12 rounded-full border-[1.5px] border-ink text-xl disabled:opacity-30" aria-label="Pièce suivante">→</button>
        <span className="text-sm text-muted md:hidden">Glissez pour la suivante</span>
      </div>
    </div>
  );
}
