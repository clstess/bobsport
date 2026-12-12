"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Announcement = { id: string; title: string; href?: string | null; ctaLabel?: string | null; bg: string; dark: boolean };

/** Bandeau d'annonce tout en haut du site. Plusieurs annonces défilent toutes les 5 s ; fermable pour la session. */
export function AnnouncementBar({ items, preview = false }: { items: Announcement[]; preview?: boolean }) {
  const [i, setI] = useState(0);
  const [hidden, setHidden] = useState(false);
  const key = `bobsport-annonce-${items.map((a) => a.id).join("-")}`;

  useEffect(() => {
    if (preview) return;
    try { if (sessionStorage.getItem(key) === "1") setHidden(true); } catch {}
  }, [key, preview]);
  useEffect(() => {
    if (items.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((k) => (k + 1) % items.length), 5000);
    return () => clearInterval(t);
  }, [items.length]);

  if (!items.length || hidden) return null;
  const a = items[i % items.length];
  return (
    <div role="region" aria-label="Annonce" className={`relative text-sm ${a.dark ? "text-white" : "text-ink"}`} style={{ background: a.bg }}>
      <p key={a.id} className="mx-auto max-w-7xl px-10 py-2 text-center font-semibold" aria-live="polite">
        {a.title}
        {a.href && (preview
          ? <span className="ml-2 underline underline-offset-2">{a.ctaLabel || "En savoir plus"}</span>
          : <Link href={a.href} className="ml-2 underline underline-offset-2">{a.ctaLabel || "En savoir plus"}</Link>)}
      </p>
      <button type="button" aria-label="Fermer l'annonce" className="absolute right-2 top-1/2 -translate-y-1/2 grid h-7 w-7 place-items-center rounded-full hover:bg-black/10"
        onClick={() => { setHidden(true); if (!preview) { try { sessionStorage.setItem(key, "1"); } catch {} } }}>✕</button>
    </div>
  );
}
