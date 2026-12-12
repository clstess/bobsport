"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useFavorites } from "@/store/favorites";

export function FavoritesLink() {
  const n = useFavorites((s) => s.items.length);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? n : 0;
  return (
    <Link href="/favoris" className="relative inline-flex items-center gap-2 font-semibold" aria-label={`Favoris, ${count} article${count > 1 ? "s" : ""}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
      <span className="sr-only">Favoris</span>
      {count > 0 && <span className="absolute -top-2 left-3.5 min-w-5 h-5 px-1 rounded-full bg-ink text-white text-xs grid place-items-center">{count}</span>}
    </Link>
  );
}
