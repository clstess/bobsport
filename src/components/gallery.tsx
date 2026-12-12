"use client";
import Image from "next/image";
import { useState } from "react";

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  if (images.length === 0) return <div className="aspect-square rounded-3xl bg-card" />;
  return (
    <div>
      <div className="relative aspect-square rounded-3xl overflow-hidden bg-card">
        <Image src={images[active]} alt={alt} fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-3">
          {images.map((src, i) => (
            <button key={src} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === active}
              className={`relative aspect-square rounded-xl overflow-hidden bg-card ring-2 ${i === active ? "ring-ink" : "ring-transparent"}`}>
              <Image src={src} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
