"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type FavoriteItem = { slug: string; name: string; price: number; image?: string; category?: string };

type FavState = {
  items: FavoriteItem[];
  toggle: (item: FavoriteItem) => void;
  has: (slug: string) => boolean;
};

export const useFavorites = create<FavState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (item) =>
        set((s) => ({
          items: s.items.some((i) => i.slug === item.slug) ? s.items.filter((i) => i.slug !== item.slug) : [item, ...s.items],
        })),
      has: (slug) => get().items.some((i) => i.slug === slug),
    }),
    { name: "bobsport-favoris" },
  ),
);
