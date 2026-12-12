"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProductCard, type CardProduct } from "./product-card";

/** Rangée de produits qui défile à l'horizontale, avec flèches et lien « Tout voir ». */
export function ProductRow({ title, href, products, hint }: { title: string; href?: string; products: CardProduct[]; hint?: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { el.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);

  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  if (products.length === 0) return null;
  const id = `rangee-${title.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section className="mx-auto max-w-7xl px-4 mt-14" aria-labelledby={id}>
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <h2 id={id} className="text-2xl md:text-3xl font-bold" style={{ fontStretch: "110%" }}>{title}</h2>
          {hint && <p className="text-sm text-muted mt-0.5">{hint}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {href && <Link href={href} className="mr-2 font-semibold underline underline-offset-4">Tout voir</Link>}
          <button onClick={() => move(-1)} disabled={edge.start} aria-label={`Défiler ${title} vers la gauche`}
            className="hidden sm:grid h-10 w-10 place-items-center rounded-full border border-line bg-card disabled:opacity-30">←</button>
          <button onClick={() => move(1)} disabled={edge.end} aria-label={`Défiler ${title} vers la droite`}
            className="hidden sm:grid h-10 w-10 place-items-center rounded-full border border-line bg-card disabled:opacity-30">→</button>
        </div>
      </div>
      <ul ref={track} className="-mx-4 px-4 -mt-12 pt-12 pointer-events-none [&>li]:pointer-events-auto flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((p) => (
          <li key={p.slug} className="snap-start shrink-0 w-[44%] sm:w-[30%] md:w-[22.5%] lg:w-[15.5%]">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
