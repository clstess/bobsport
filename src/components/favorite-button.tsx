"use client";
import { useEffect, useState } from "react";
import { useFavorites, type FavoriteItem } from "@/store/favorites";

export function FavoriteButton({ item, className = "" }: { item: FavoriteItem; className?: string }) {
  const items = useFavorites((s) => s.items);
  const toggle = useFavorites((s) => s.toggle);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const active = mounted && items.some((i) => i.slug === item.slug);

  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(item); }}
      aria-pressed={active}
      aria-label={active ? `Retirer ${item.name} des favoris` : `Ajouter ${item.name} aux favoris`}
      className={`grid h-9 w-9 place-items-center rounded-full bg-card/95 shadow-sm transition-transform active:scale-90 ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill={active ? "#e8321f" : "none"} stroke={active ? "#e8321f" : "currentColor"} strokeWidth="2">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    </button>
  );
}
