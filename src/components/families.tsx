"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export type Family = { slug: string; name: string; count: number; text: string; image?: string };

/**
 * « Les familles » : une carte ouverte en grand, les autres en colonnes étroites avec leur nom à la verticale.
 * Survol, focus ou toucher ouvre une famille. Sur mobile, les cartes s'empilent et s'ouvrent en hauteur.
 */
export function Families({ families }: { families: Family[] }) {
  const [active, setActive] = useState(0);

  return (
    <ul className="flex flex-col gap-3 md:flex-row md:h-[400px]" role="list">
      {families.map((f, i) => {
        const open = i === active;
        return (
          <li
            key={f.slug}
            onMouseEnter={() => setActive(i)}
            onFocusCapture={() => setActive(i)}
            className={`relative overflow-hidden rounded-2xl bg-ink text-white transition-[flex-grow,height] duration-500 ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none
              ${open ? "h-[380px] md:h-auto md:grow-[5]" : "h-20 md:h-auto md:grow"} md:basis-0 md:min-w-[86px]`}
          >
            {f.image && (
              <Image src={f.image} alt="" fill sizes={open ? "(min-width: 768px) 50vw, 100vw" : "20vw"}
                className={`object-cover transition-transform duration-700 ${open ? "scale-100" : "scale-110"}`} />
            )}
            <div className={`absolute inset-0 ${open ? "bg-gradient-to-t from-black/85 via-black/45 to-black/10" : "bg-black/45"}`} />

            {/* Fermée : nom à la verticale (bureau) ou à l'horizontale (mobile) */}
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-expanded={open}
              aria-controls={`famille-${f.slug}`}
              className={`absolute inset-0 flex items-center px-5 md:items-end md:justify-center md:px-0 md:pb-6 ${open ? "pointer-events-none opacity-0" : "opacity-100"} transition-opacity`}
              tabIndex={open ? -1 : 0}
            >
              <span className="display text-3xl md:text-4xl md:[writing-mode:vertical-rl] md:rotate-180">{f.name}</span>
              <span className="ml-auto text-sm text-white/70 md:hidden">{f.count} pièces</span>
            </button>

            {/* Ouverte : le détail */}
            <div
              id={`famille-${f.slug}`}
              className={`absolute inset-x-0 bottom-0 p-6 md:p-9 transition-[opacity,transform] duration-500 ${open ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-4"}`}
              aria-hidden={!open}
            >
              <p className="text-sm font-semibold text-white/75">{f.count} pièce{f.count > 1 ? "s" : ""}</p>
              <h3 className="display text-5xl sm:text-6xl md:text-7xl mt-1">{f.name}</h3>
              <p className="mt-3 max-w-md text-white/85">{f.text}</p>
              <Link href={`/boutique/${f.slug}`} tabIndex={open ? 0 : -1}
                className="btn mt-6 h-11! bg-white text-ink hover:bg-white/85">
                Voir les {f.name.toLowerCase()} →
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
